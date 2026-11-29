const express = require("express");
const router = express.Router();
const { createHmac, timingSafeEqual } = require("crypto");
const Razorpay = require("razorpay");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { requireAuth } = require("../middleware/auth");

const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    const error = new Error("Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
    error.status = 503;
    throw error;
  }
  return { client: new Razorpay({ key_id: keyId, key_secret: keySecret }), keyId };
};

const createRazorpayOrder = async (order) => {
  const { client, keyId } = getRazorpay();
  let gatewayOrder;
  if (order.razorpayOrderId) {
    gatewayOrder = { id: order.razorpayOrderId, amount: Math.round(order.totalAmount * 100), currency: "INR" };
  } else {
    gatewayOrder = await client.orders.create({
      amount: Math.round(order.totalAmount * 100),
      currency: "INR",
      receipt: order._id.toString(),
    });
    order.razorpayOrderId = gatewayOrder.id;
    await order.save();
  }

  return {
    keyId,
    orderId: gatewayOrder.id,
    amount: gatewayOrder.amount,
    currency: gatewayOrder.currency,
    name: "ShopEasy",
    description: `Order ${order._id.toString().slice(-6).toUpperCase()}`,
    prefill: { name: order.customerName, email: order.customerEmail },
  };
};


router.get("/", requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


router.post("/", requireAuth, async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      items,
      shippingAddress,
      paymentMethod = "cod",
    } = req.body;

    if (
      typeof customerName !== "string" || !customerName.trim() ||
      typeof customerEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
      typeof shippingAddress !== "string" || !shippingAddress.trim() ||
      !Array.isArray(items) || items.length === 0 || items.length > 50 ||
      !["cod", "razorpay"].includes(paymentMethod)
    ) {
      return res.status(400).json({ success: false, message: "Enter valid customer and shipping details and at least one item." });
    }
    if (paymentMethod === "razorpay") getRazorpay();

    const quantities = new Map();
    for (const item of items) {
      if (
        !item || !/^[a-f\d]{24}$/i.test(item.productId || "") ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99
      ) {
        return res.status(400).json({ success: false, message: "Each item needs a valid product and quantity between 1 and 99." });
      }
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }

    if ([...quantities.values()].some((quantity) => quantity > 99)) {
      return res.status(400).json({ success: false, message: "A product quantity cannot exceed 99." });
    }

    const ids = [...quantities.keys()];
    const products = await Product.find({ _id: { $in: ids } });
    if (products.length !== ids.length) {
      return res.status(404).json({ success: false, message: "One or more products are no longer available." });
    }

    const orderItems = products.map((product) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity: quantities.get(product._id.toString()),
    }));
    const totalAmount = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const decremented = [];
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        await Promise.all(decremented.map((entry) =>
          Product.updateOne({ _id: entry.product }, { $inc: { stock: entry.quantity } })
        ));
        return res.status(409).json({ success: false, message: `Not enough stock for ${item.name}. Please refresh your cart.` });
      }
      decremented.push(item);
    }

    let order;
    try {
      order = await Order.create({
        user: req.user._id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        items: orderItems,
        totalAmount,
        paymentMethod,
        paymentStatus: "pending",
        shippingAddress: shippingAddress.trim(),
      });
      if (paymentMethod === "razorpay") {
        const payment = await createRazorpayOrder(order);
        return res.status(201).json({
          success: true,
          data: order,
          payment,
          message: "Order created. Complete payment to confirm your purchase.",
        });
      }
    } catch (error) {
      if (order) await Order.deleteOne({ _id: order._id });
      await Promise.all(decremented.map((entry) =>
        Product.updateOne({ _id: entry.product }, { $inc: { stock: entry.quantity } })
      ));
      throw error;
    }

    res.status(201).json({ success: true, data: order, message: "Order placed successfully!" });
  } catch (err) {
    console.error("Order creation failed:", err.message);
    res.status(err.status || 500).json({
      success: false,
      message: err.status ? err.message : "Could not place order right now.",
    });
  }
});

router.post("/:id/razorpay-order", requireAuth, async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid order ID." });
  }
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
      paymentMethod: "razorpay",
      paymentStatus: "pending",
      status: "pending",
    });
    if (!order) {
      return res.status(404).json({ success: false, message: "Pending online payment order not found." });
    }
    const payment = await createRazorpayOrder(order);
    res.json({ success: true, data: order, payment });
  } catch (err) {
    console.error("Razorpay order creation failed:", err.message);
    res.status(err.status || 500).json({
      success: false,
      message: err.status ? err.message : "Could not start payment right now.",
    });
  }
});

router.post("/verify-payment", requireAuth, async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (
    !/^[a-f\d]{24}$/i.test(orderId || "") ||
    typeof razorpay_order_id !== "string" ||
    typeof razorpay_payment_id !== "string" ||
    !/^[a-f\d]{64}$/i.test(razorpay_signature || "")
  ) {
    return res.status(400).json({ success: false, message: "Invalid Razorpay payment details." });
  }

  try {
    const { keySecret } = getRazorpay();
    const expected = createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest();
    const received = Buffer.from(razorpay_signature, "hex");
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return res.status(400).json({ success: false, message: "Payment signature verification failed." });
    }

    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id,
      paymentMethod: "razorpay",
      razorpayOrderId: razorpay_order_id,
    });
    if (!order) {
      return res.status(404).json({ success: false, message: "Payment order not found." });
    }
    if (order.paymentStatus === "paid") {
      if (order.razorpayPaymentId !== razorpay_payment_id) {
        return res.status(409).json({ success: false, message: "A different payment has already been confirmed for this order." });
      }
      return res.json({ success: true, data: order, message: "Payment already confirmed." });
    }
    if (order.paymentStatus !== "pending" || order.status !== "pending") {
      return res.status(409).json({ success: false, message: "This order is no longer awaiting payment." });
    }

    order.paymentStatus = "paid";
    order.razorpayPaymentId = razorpay_payment_id;
    await order.save();
    res.json({ success: true, data: order, message: "Payment verified successfully." });
  } catch (err) {
    console.error("Razorpay payment verification failed:", err.message);
    res.status(err.status || 500).json({
      success: false,
      message: err.status ? err.message : "Could not verify payment right now.",
    });
  }
});

router.patch("/:id/payment-method", requireAuth, async (req, res) => {
  const paymentMethod = req.body && req.body.paymentMethod;
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid order ID." });
  }
  if (!["cod", "razorpay"].includes(paymentMethod)) {
    return res.status(400).json({ success: false, message: "Choose a valid payment method." });
  }

  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
        status: "pending",
        paymentStatus: "pending",
        razorpayOrderId: { $in: ["", null] },
      },
      { $set: { paymentMethod } },
      { new: true, runValidators: true }
    );
    if (!order) {
      const existingOrder = await Order.exists({ _id: req.params.id, user: req.user._id });
      if (!existingOrder) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }
      return res.status(409).json({
        success: false,
        message: "Payment options can only be changed while the order and payment are pending.",
      });
    }
    res.json({ success: true, data: order, message: "Payment option updated." });
  } catch (err) {
    console.error("Payment option update failed:", err.message);
    res.status(500).json({ success: false, message: "Could not update the payment option right now." });
  }
});

// Decline an unpaid order (e.g. the customer closed the Razorpay window).
// The order is marked cancelled / payment failed and the reserved stock is returned.
router.post("/:id/cancel", requireAuth, async (req, res) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid order ID." });
  }
  try {
    const existing = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    if (existing.status === "cancelled") {
      return res.json({ success: true, data: existing, message: "Order was already declined." });
    }
    if (existing.status !== "pending" || existing.paymentStatus !== "pending") {
      return res.status(409).json({
        success: false,
        message: "Only orders that are still awaiting payment can be declined.",
      });
    }

    // Safety net: never decline an order if Razorpay already holds a payment for it.
    if (existing.paymentMethod === "razorpay" && existing.razorpayOrderId) {
      let payments;
      try {
        const { client } = getRazorpay();
        payments = await client.orders.fetchPayments(existing.razorpayOrderId);
      } catch (error) {
        console.error("Could not check Razorpay payments before cancelling:", error.message);
        return res.status(502).json({
          success: false,
          message: "Could not confirm the payment status with Razorpay. Please try again in a moment.",
        });
      }
      const holdsMoney = (payments.items || []).some((p) => ["captured", "authorized"].includes(p.status));
      if (holdsMoney) {
        return res.status(409).json({
          success: false,
          message: "A payment for this order was received and is being confirmed, so it cannot be declined.",
        });
      }
    }

    // Atomic status flip, so stock is restored exactly once even on double requests.
    const order = await Order.findOneAndUpdate(
      { _id: existing._id, user: req.user._id, status: "pending", paymentStatus: "pending" },
      { $set: { status: "cancelled", paymentStatus: "failed" } },
      { new: true }
    );
    if (!order) {
      const latest = await Order.findOne({ _id: existing._id, user: req.user._id });
      return res.json({ success: true, data: latest, message: "Order was already declined." });
    }

    await Promise.all(order.items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })
    ));
    res.json({ success: true, data: order, message: "Payment cancelled. The order was declined and your items were released." });
  } catch (err) {
    console.error("Order cancellation failed:", err.message);
    res.status(500).json({ success: false, message: "Could not decline the order right now." });
  }
});

// GET order by id
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).populate("items.product");
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
