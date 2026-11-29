const publicKey = import.meta.env.VITE_RAZORPAY_KEY_ID;

export const openRazorpayCheckout = ({
  payment,
  handler,
  onDismiss,
  onFailure,
}) => {
  if (!window.Razorpay) {
    throw new Error("Razorpay checkout could not be loaded. Check your internet connection and try again.");
  }

  const checkoutKey = publicKey || payment?.keyId;
  if (!checkoutKey) {
    throw new Error("Razorpay is not configured. Set VITE_RAZORPAY_KEY_ID.");
  }

  // Once a payment succeeds the modal closes itself; make sure that is never
  // mistaken for the customer cancelling.
  let completed = false;

  const checkout = new window.Razorpay({
    key: checkoutKey,
    amount: payment.amount,
    currency: payment.currency,
    name: payment.name,
    description: payment.description,
    order_id: payment.orderId,
    prefill: payment.prefill,
    handler: (response) => {
      completed = true;
      return handler(response);
    },
    modal: {
      // Closing the window now declines the order, so ask before closing.
      confirm_close: true,
      ondismiss: () => {
        if (!completed && onDismiss) onDismiss();
      },
    },
    theme: { color: "#5b3df5" },
  });

  checkout.on("payment.failed", onFailure);
  checkout.open();
};
