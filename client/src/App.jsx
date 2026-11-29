import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  cancelOrder,
  fetchCurrentUser,
  fetchProducts,
  fetchOrders,
  createRazorpayOrder,
  loginWithGoogle,
  loginUser,
  logoutUser,
  placeOrder,
  registerUser,
  updateOrderPaymentMethod,
  verifyRazorpayPayment,
} from "./api";
import { openRazorpayCheckout } from "./razorpay";
import { applyTheme, getInitialTheme } from "./theme";
import {
  ArrowIcon, BagIcon, CartIcon, CheckIcon, CloseIcon, HeadsetIcon, MinusIcon, MoonIcon,
  PlusIcon, ReturnIcon, SearchIcon, ShieldIcon, StarIcon, SunIcon, TrashIcon, TruckIcon, UserIcon,
} from "./icons";

const DEPARTMENTS = [
  { name: "Mobiles & Accessories", short: "Mobiles", emoji: "📱", tone: "violet" },
  { name: "Electronics", short: "Electronics", emoji: "🎧", tone: "blue" },
  { name: "Fashion", short: "Fashion", emoji: "👟", tone: "pink" },
  { name: "Home & Kitchen", short: "Home", emoji: "🛋️", tone: "amber" },
  { name: "Beauty & Personal Care", short: "Beauty", emoji: "💄", tone: "rose" },
  { name: "Sports & Outdoors", short: "Sports", emoji: "🏏", tone: "green" },
  { name: "Books & Stationery", short: "Books", emoji: "📚", tone: "orange" },
  { name: "Grocery & Daily Needs", short: "Grocery", emoji: "🥬", tone: "teal" },
  { name: "Vehicles & Accessories", short: "Vehicles", emoji: "🚗", tone: "blue" },
];

const inr = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const shortId = (id) => id.slice(-6).toUpperCase();
let googleIdentityScript;

const loadGoogleIdentity = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleIdentityScript) {
    googleIdentityScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Google sign-in could not be loaded."));
      document.head.appendChild(script);
    });
  }
  return googleIdentityScript;
};

/* ─── SMALL PIECES ─────────────────────────────────────────────── */
function Rating({ rating }) {
  if (!Number.isFinite(rating) || rating <= 0) return null;
  return (
    <span className="rating" aria-label={`${rating.toFixed(1)} out of 5`}>
      <StarIcon size={13} />
      {rating.toFixed(1)}
    </span>
  );
}

function Toast({ toasts }) {
  return (
    <div className="toast-container" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>{t.message}</div>
      ))}
    </div>
  );
}

function ThemeToggle({ theme, onToggle }) {
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      onClick={onToggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      <span className="theme-icons" data-mode={theme}>
        <SunIcon className="sun" />
        <MoonIcon className="moon" />
      </span>
    </button>
  );
}

function QtyStepper({ qty, max, name, onDecrease, onIncrease, size = "md" }) {
  return (
    <div className={`stepper stepper-${size}`} role="group" aria-label={`${name} quantity`}>
      <button type="button" onClick={onDecrease} aria-label={`Decrease ${name} quantity`}>
        {qty === 1 && size === "md" ? <TrashIcon size={16} /> : <MinusIcon size={16} />}
      </button>
      <output aria-live="polite">{qty}</output>
      <button type="button" onClick={onIncrease} disabled={qty >= max} aria-label={`Increase ${name} quantity`}>
        <PlusIcon size={16} />
      </button>
    </div>
  );
}

/* ─── NAVBAR ───────────────────────────────────────────────────── */
function Navbar({ cartCount, page, setPage, user, onAccount, onLogout, search, setSearch, onCategory, category, theme, onToggleTheme }) {
  return (
    <>
      <div className="announcement">
        <span>Free delivery on orders over ₹999</span>
        <span className="announcement-note">30-day easy returns</span>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <button className="nav-logo" onClick={() => setPage("home")} aria-label="ShopEasy home">
            <span className="logo-mark"><BagIcon size={20} /></span>
            <span className="logo-word">Shop<b>Easy</b></span>
          </button>
          <form
            className="header-search"
            role="search"
            onSubmit={(event) => { event.preventDefault(); setPage("products"); }}
          >
            <SearchIcon size={18} />
            <input
              type="search"
              placeholder="Search for phones, shoes, tea, anything"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                if (event.target.value) setPage("products");
              }}
              aria-label="Search products"
            />
            <button type="submit">Search</button>
          </form>
          <div className="header-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            {user ? (
              <>
                <button className="account-button" onClick={() => onAccount("profile")} title="Your orders">
                  <span className="account-avatar">{user.name.charAt(0).toUpperCase()}</span>
                  <span className="account-name">{user.name.split(" ")[0]}</span>
                </button>
                <button className="text-btn logout-link" onClick={onLogout}>Sign out</button>
              </>
            ) : (
              <button className="text-btn signin-btn" onClick={() => onAccount("login")}>
                <UserIcon size={18} /><span>Sign in</span>
              </button>
            )}
            <button className={`text-btn orders-link ${page === "orders" ? "is-active" : ""}`} onClick={() => setPage("orders")}>
              Orders
            </button>
            <button className="cart-btn" onClick={() => setPage("cart")} aria-label={`Cart with ${cartCount} items`}>
              <CartIcon size={20} />
              <span className="cart-label">Cart</span>
              <span className={`cart-badge ${cartCount ? "has-items" : ""}`}>{cartCount}</span>
            </button>
          </div>
        </div>
        <nav className="department-nav" aria-label="Shop departments">
          <button className={page === "home" ? "department-link active" : "department-link"} onClick={() => setPage("home")}>Discover</button>
          {DEPARTMENTS.map((department) => (
            <button
              className={page === "products" && category === department.name ? "department-link active" : "department-link"}
              key={department.name}
              onClick={() => onCategory(department.name)}
            >
              {department.name}
            </button>
          ))}
        </nav>
      </header>
    </>
  );
}

/* ─── PRODUCT CARD ─────────────────────────────────────────────── */
function ProductCard({ product, qty, onChangeQty }) {
  const outOfStock = product.stock === 0;
  const stock = Number.isFinite(product.stock) ? product.stock : 99;
  return (
    <article className="product-card">
      <div className="product-img-wrap">
        <img
          src={product.image || "/product-placeholder.svg"}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/product-placeholder.svg";
          }}
        />
        {!outOfStock && product.stock < 5 && <span className="low-stock-badge">Only {product.stock} left</span>}
      </div>
      <div className="product-info">
        <div className="product-meta">
          <span className="product-category">{product.category}</span>
          <Rating rating={product.rating} />
        </div>
        <h3>{product.name}</h3>
        <p className="product-desc">{product.description}</p>
        <div className="product-footer">
          <div className="price-block">
            <span className="price">{inr(product.price)}</span>
          </div>
          {outOfStock ? (
            <button className="add-btn" disabled>Out of stock</button>
          ) : qty > 0 ? (
            <QtyStepper
              qty={qty}
              max={stock}
              name={product.name}
              onDecrease={() => onChangeQty(product, -1)}
              onIncrease={() => onChangeQty(product, 1)}
            />
          ) : (
            <button className="add-btn" onClick={() => onChangeQty(product, 1)}>
              <PlusIcon size={16} /> Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function ProductGrid({ products, cartQty, onChangeQty }) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} qty={cartQty[product._id] || 0} onChangeQty={onChangeQty} />
      ))}
    </div>
  );
}

function ProductShowcase({ title, subtitle, products, loading, error, onRetry, onExplore, cartQty, onChangeQty }) {
  return (
    <section className="section-block showcase-section">
      <div className="section-heading">
        <div><h2>{title}</h2><p className="section-subtitle">{subtitle}</p></div>
        <button className="text-link" onClick={onExplore}>View all <ArrowIcon size={16} /></button>
      </div>
      {loading ? (
        <div className="loading-grid">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-card" />)}</div>
      ) : error ? (
        <div className="catalog-error" role="status"><p>{error}</p><button className="text-link" onClick={onRetry}>Try again</button></div>
      ) : products.length ? (
        <ProductGrid products={products} cartQty={cartQty} onChangeQty={onChangeQty} />
      ) : <p className="inline-empty">No products to show yet. Check back in a moment.</p>}
    </section>
  );
}

/* ─── HOME ─────────────────────────────────────────────────────── */
function HomePage({ products, loading, error, setPage, setSearch, setCategory, cartQty, onChangeQty, onRetry }) {
  const featured = products.filter((product) => product.featured).slice(0, 4);
  const openCategory = (category) => {
    setSearch("");
    setCategory(category);
    setPage("products");
  };

  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-eyebrow">SHOP EVERYTHING IN ONE PLACE</span>
          <h1>Everything you need.<br />All in one place.</h1>
          <p>Explore everyday essentials, electronics, fashion, home, beauty, groceries, sports and more — all in one easy shopping experience.</p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => setPage("products")}>Start shopping</button>
            <button className="btn-ghost" onClick={() => openCategory("All")}>Browse all products</button>
          </div>
          <ul className="hero-points">
            <li><CheckIcon size={16} /> Convenient shopping</li>
            <li><CheckIcon size={16} /> Easy returns</li>
            <li><CheckIcon size={16} /> Secure checkout</li>
          </ul>
        </div>
        <div className="hero-side" aria-hidden="true">
          <div className="hero-side-icon">🛍️</div>
          <span>Discover more. Shop with ease.</span>
        </div>
      </section>

      <section className="benefit-strip" aria-label="ShopEasy benefits">
        <div><TruckIcon /><span><strong>Fast delivery</strong><small>Free over ₹999</small></span></div>
        <div><ReturnIcon /><span><strong>Easy returns</strong><small>30 days to decide</small></span></div>
        <div><ShieldIcon /><span><strong>Safe payments</strong><small>UPI, cards, net banking</small></span></div>
        <div><HeadsetIcon /><span><strong>Real support</strong><small>We’re here to help</small></span></div>
      </section>

      <section className="section-block categories-section">
        <div className="section-heading">
          <div><h2>Shop by category</h2><p className="section-subtitle">Pick an aisle and dive in</p></div>
          <button className="text-link" onClick={() => setPage("products")}>View all <ArrowIcon size={16} /></button>
        </div>
        <div className="category-grid">
          {DEPARTMENTS.map((department) => (
            <button className={`category-card tone-${department.tone}`} key={department.name} onClick={() => openCategory(department.name)}>
              <span className="category-emoji" aria-hidden="true">{department.emoji}</span>
              <span className="category-title">{department.short}</span>
            </button>
          ))}
        </div>
      </section>

      <ProductShowcase
        title="Popular right now"
        subtitle="What other shoppers are picking up"
        products={featured.length ? featured : products.slice(0, 4)}
        loading={loading}
        error={error}
        onRetry={onRetry}
        onExplore={() => setPage("products")}
        cartQty={cartQty}
        onChangeQty={onChangeQty}
      />


    </div>
  );
}

/* ─── PRODUCTS PAGE ─────────────────────────────────────────────── */
function ProductsPage({ cartQty, onChangeQty, search, setSearch, category, setCategory }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sort, setSort] = useState("");

  const categories = ["All", ...DEPARTMENTS.map((department) => department.name)];

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (category !== "All") params.category = category;
      if (sort) params.sort = sort;
      const data = await fetchProducts(params);
      setProducts(data.data || []);
      setLoadError("");
    } catch (err) {
      setLoadError(err.message || "Could not load products from the server.");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, sort]);

  useEffect(() => {
    const timer = setTimeout(loadProducts, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadProducts, search]);

  return (
    <section className="products-page">
      <div className="products-header">
        <div>
          <h2>{category === "All" ? "All products" : category}</h2>
          <p className="section-subtitle">
            {loading ? "Loading the shelves…" : `${products.length} ${products.length === 1 ? "product" : "products"}${search ? ` for “${search}”` : ""}`}
          </p>
        </div>
        <select className="sort-select" aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">Sort: Newest</option>
          <option value="price_asc">Price: Low to high</option>
          <option value="price_desc">Price: High to low</option>
          <option value="rating">Top rated</option>
        </select>
      </div>

      <div className="filters">
        <label className="search-input">
          <SearchIcon size={18} />
          <input
            type="text"
            placeholder="Search products"
            aria-label="Search products"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="category-tabs">
          {categories.map((c) => (
            <button
              key={c}
              className={category === c ? "cat-btn active" : "cat-btn"}
              onClick={() => setCategory(c)}
            >{c}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <p>{loadError || "Nothing matched. Try a different search or category."}</p>
          {loadError && <button className="text-link" onClick={loadProducts}>Try again</button>}
        </div>
      ) : (
        <ProductGrid products={products} cartQty={cartQty} onChangeQty={onChangeQty} />
      )}
    </section>
  );
}

/* ─── CART PAGE ─────────────────────────────────────────────────── */
function CartPage({ cart, setCart, addToast, setPage, user, onAccount }) {
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", address: "" });
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [placing, setPlacing] = useState(false);

  const updateQty = (id, delta) => {
    setCart((prev) => prev.map((item) => {
      if (item._id !== id) return item;
      const stock = Number.isFinite(item.stock) ? item.stock : 99;
      const quantity = Math.max(0, Math.min(stock, item.qty + delta));
      if (quantity === item.qty && delta > 0) addToast("That’s all the stock currently available.", "warning");
      return { ...item, qty: quantity };
    }).filter((item) => item.qty > 0));
  };

  const removeItem = (id) => setCart((prev) => prev.filter((item) => item._id !== id));

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleCheckout = async () => {
    if (!user) {
      addToast("Please sign in before placing your order.", "warning");
      onAccount("login");
      return;
    }
    if (!form.name.trim() || !form.email.trim() || !form.address.trim()) {
      addToast("Please complete your name, email, and delivery address.", "warning");
      return;
    }
    if (cart.length === 0) {
      addToast("Your cart is empty.", "warning");
      return;
    }
    setPlacing(true);
    let orderCreated = false;
    try {
      const orderData = {
        customerName: form.name,
        customerEmail: form.email,
        shippingAddress: form.address,
        paymentMethod,
        items: cart.map((item) => ({ productId: item._id, quantity: item.qty })),
      };
      const data = await placeOrder(orderData);
      orderCreated = true;
      const createdOrderId = data.data._id;
      setCart([]);
      setForm({ name: "", email: "", address: "" });
      if (paymentMethod === "razorpay") {
        openRazorpayCheckout({
          payment: data.payment,
          handler: async (response) => {
            try {
              await verifyRazorpayPayment({
                orderId: createdOrderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              addToast(`Payment confirmed. Order ${shortId(createdOrderId)}`, "success");
              setPage("orders");
            } catch (error) {
              addToast(error.message || "Payment could not be verified. Your order remains pending.", "error");
              setPage("orders");
            }
          },
          // Closing the payment window declines the order instead of leaving it pending.
          onDismiss: async () => {
            try {
              const result = await cancelOrder(createdOrderId);
              addToast(result.message || "Payment cancelled. The order was declined.", "warning");
            } catch (error) {
              addToast(error.message || "Payment was not completed.", "error");
            }
            setPage("orders");
          },
          onFailure: (response) => {
            addToast(response.error?.description || "That payment attempt failed. You can try again in the payment window.", "error");
          },
        });
      } else {
        addToast(`${data.message} Order ${shortId(createdOrderId)}`, "success");
        setPage("orders");
      }
    } catch (err) {
      addToast(err.message, "error");
      if (orderCreated) setPage("orders");
    } finally {
      setPlacing(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="empty-cart">
        <span className="empty-emoji" aria-hidden="true">🛒</span>
        <h2>Your cart is empty</h2>
        <p>Add a few things you like and they’ll show up here.</p>
        <button className="btn-primary" onClick={() => setPage("products")}>Browse products</button>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="page-heading"><h2>Your cart</h2><p className="section-subtitle">{cart.reduce((n, i) => n + i.qty, 0)} items ready for checkout</p></div>
      <div className="cart-layout">
        <div className="cart-items">
          {cart.map((item) => (
            <div key={item._id} className="cart-item">
              <img
                src={item.image || "/product-placeholder.svg"}
                alt={item.name}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = "/product-placeholder.svg";
                }}
              />
              <div className="cart-item-info">
                <h4>{item.name}</h4>
                <p className="cart-item-price">{inr(item.price)} each</p>
                <button className="remove-btn" onClick={() => removeItem(item._id)}><TrashIcon size={14} /> Remove</button>
              </div>
              <QtyStepper
                qty={item.qty}
                max={Number.isFinite(item.stock) ? item.stock : 99}
                name={item.name}
                size="sm"
                onDecrease={() => updateQty(item._id, -1)}
                onIncrease={() => updateQty(item._id, 1)}
              />
              <span className="cart-item-total">{inr(item.price * item.qty)}</span>
            </div>
          ))}
        </div>

        <div className="checkout-panel">
          <h3>Order summary</h3>
          <div className="order-summary">
            {cart.map((item) => (
              <div key={item._id} className="summary-row">
                <span>{item.name} × {item.qty}</span>
                <span>{inr(item.price * item.qty)}</span>
              </div>
            ))}
            <div className="summary-row total-row">
              <strong>Total</strong>
              <strong>{inr(total)}</strong>
            </div>
          </div>

          <div className="checkout-form">
            <h3>Delivery details</h3>
            <input
              aria-label="Full name"
              placeholder="Full name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              type="email"
              aria-label="Email address"
              placeholder="Email address"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <textarea
              aria-label="Shipping address"
              placeholder="Delivery address"
              required
              rows={3}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <fieldset className="payment-options">
              <legend>Payment method</legend>
              <label className={paymentMethod === "razorpay" ? "selected" : ""}>
                <input type="radio" name="paymentMethod" value="razorpay" checked={paymentMethod === "razorpay"} onChange={() => setPaymentMethod("razorpay")} />
                <span><strong>Pay online</strong><small>UPI, cards, net banking and more via Razorpay</small></span>
              </label>
              <label className={paymentMethod === "cod" ? "selected" : ""}>
                <input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} />
                <span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span>
              </label>
            </fieldset>
            {paymentMethod === "razorpay" && <p className="payment-notice">Payments are processed by Razorpay. ShopEasy never stores your card or UPI details. Closing the payment window cancels the order.</p>}
            <button className="btn-checkout" onClick={handleCheckout} disabled={placing}>
              {placing ? "Starting checkout…" : user ? paymentMethod === "razorpay" ? `Pay ${inr(total)}` : `Place order · ${inr(total)}` : "Sign in to checkout"}
            </button>
            {!user && <p className="checkout-hint">Your cart will be waiting after you sign in.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── ORDERS PAGE ───────────────────────────────────────────────── */
const STATUS_LABEL = { pending: "Pending", processing: "Processing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };

function OrdersPage({ addToast, user, onAccount }) {
  const [orders, setOrders] = useState([]);
  const [paymentChoices, setPaymentChoices] = useState({});
  const [savingOrderId, setSavingOrderId] = useState(null);
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchOrders()
      .then((data) => {
        const loadedOrders = data.data || [];
        setOrders(loadedOrders);
        setPaymentChoices(Object.fromEntries(
          loadedOrders.map((order) => [order._id, order.paymentMethod || "cod"])
        ));
      })
      .catch((error) => addToast(error.message || "Could not load orders.", "error"))
      .finally(() => setLoading(false));
  }, [user, addToast]);

  const replaceOrder = (updated) =>
    setOrders((currentOrders) => currentOrders.map((o) => (o._id === updated._id ? updated : o)));

  const savePaymentChoice = async (order) => {
    const paymentMethod = paymentChoices[order._id] || order.paymentMethod || "cod";
    if (paymentMethod === order.paymentMethod) return;

    setSavingOrderId(order._id);
    try {
      const result = await updateOrderPaymentMethod(order._id, paymentMethod);
      replaceOrder(result.data);
      setPaymentChoices((currentChoices) => ({
        ...currentChoices,
        [order._id]: result.data.paymentMethod,
      }));
      addToast(result.message || "Payment option updated.", "success");
    } catch (error) {
      addToast(error.message || "Could not update the payment option.", "error");
    } finally {
      setSavingOrderId(null);
    }
  };

  const declineOrder = async (order) => {
    setCancellingOrderId(order._id);
    try {
      const result = await cancelOrder(order._id);
      replaceOrder(result.data);
      addToast(result.message || "Order declined.", "warning");
    } catch (error) {
      addToast(error.message || "Could not decline the order.", "error");
    } finally {
      setCancellingOrderId(null);
      setConfirmCancelId(null);
    }
  };

  const payForOrder = async (order) => {
    setPayingOrderId(order._id);
    try {
      const { payment } = await createRazorpayOrder(order._id);
      openRazorpayCheckout({
        payment,
        handler: async (response) => {
          try {
            const result = await verifyRazorpayPayment({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            replaceOrder(result.data);
            addToast("Payment verified successfully.", "success");
          } catch (error) {
            addToast(error.message || "Payment could not be verified.", "error");
          }
        },
        // Closing the payment window declines the order; no "pay again" left behind.
        onDismiss: () => declineOrder(order),
        onFailure: (response) => {
          addToast(response.error?.description || "That payment attempt failed. You can try again in the payment window.", "error");
        },
      });
    } catch (error) {
      addToast(error.message || "Could not start payment.", "error");
    } finally {
      setPayingOrderId(null);
    }
  };

  if (!user) {
    return (
      <section className="orders-page">
        <div className="empty-state account-required">
          <span className="empty-emoji" aria-hidden="true">📦</span>
          <h2>Your orders live here</h2>
          <p>Sign in to see order updates and your shopping history.</p>
          <button className="btn-primary" onClick={() => onAccount("login")}>Sign in to continue</button>
        </div>
      </section>
    );
  }
  if (loading) return <div className="loading-state">Loading your orders…</div>;

  return (
    <div className="orders-page">
      <div className="page-heading"><h2>My orders</h2><p className="section-subtitle">Your recent purchases and updates</p></div>
      {orders.length === 0 ? (
        <div className="empty-state"><span className="empty-emoji" aria-hidden="true">📦</span><p>No orders yet. Your first one will show up here.</p></div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const cancelled = order.status === "cancelled";
            const paymentStatus = order.paymentStatus || "pending";
            const awaitingPayment = !cancelled && order.status === "pending" && paymentStatus === "pending";
            return (
              <div key={order._id} className={`order-card ${cancelled ? "is-cancelled" : ""}`}>
                <div className="order-header">
                  <div>
                    <h4>Order {shortId(order._id)}</h4>
                    <p className="order-date">{new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                  </div>
                  <div className="order-header-right">
                    <span className={`order-status status-${order.status}`}>{STATUS_LABEL[order.status] || order.status}</span>
                    <p className="order-total">{inr(order.totalAmount)}</p>
                  </div>
                </div>
                <div className="order-items">
                  {order.items.map((item, i) => (
                    <span key={i} className="order-item-pill">{item.name} × {item.quantity}</span>
                  ))}
                </div>
                <p className="order-customer">{order.customerName} · {order.customerEmail}</p>
                <div className="order-payment">
                  <div>
                    <span className="order-payment-label">Payment method</span>
                    <strong>
                      {order.paymentMethod === "razorpay"
                        ? "Razorpay (UPI, cards & more)"
                        : order.paymentMethod === "upi"
                          ? "UPI (previous demo selection)"
                          : order.paymentMethod === "card"
                            ? "Card (previous demo selection)"
                            : "Cash on delivery"}
                    </strong>
                  </div>
                  <span className={`payment-status payment-status-${cancelled ? "declined" : paymentStatus}`}>
                    {cancelled
                      ? "Declined"
                      : paymentStatus === "paid"
                        ? "Paid"
                        : paymentStatus === "failed"
                          ? "Payment failed"
                          : order.paymentMethod === "cod"
                            ? "Pay on delivery"
                            : "Pending"}
                  </span>
                </div>
                {cancelled && (
                  <p className="order-note">Payment was cancelled, so this order was declined and the items were released.</p>
                )}
                {order.paymentMethod === "razorpay" && awaitingPayment && (
                  <div className="order-payment-controls">
                    <button
                      type="button"
                      className="order-payment-save"
                      onClick={() => payForOrder(order)}
                      disabled={payingOrderId !== null || cancellingOrderId !== null}
                    >
                      {payingOrderId === order._id ? "Starting payment…" : "Pay online"}
                    </button>
                    {confirmCancelId === order._id ? (
                      <span className="confirm-inline">
                        <span>Decline this order?</span>
                        <button type="button" className="btn-danger" onClick={() => declineOrder(order)} disabled={cancellingOrderId !== null}>
                          {cancellingOrderId === order._id ? "Declining…" : "Yes, decline"}
                        </button>
                        <button type="button" className="btn-quiet" onClick={() => setConfirmCancelId(null)}>Keep it</button>
                      </span>
                    ) : (
                      <button type="button" className="btn-quiet" onClick={() => setConfirmCancelId(order._id)} disabled={payingOrderId !== null}>
                        Cancel order
                      </button>
                    )}
                  </div>
                )}
                {awaitingPayment && !order.razorpayOrderId && (
                  <div className="order-payment-controls order-payment-change">
                    <label>
                      Change payment option
                      <select
                        aria-label={`Payment option for order ${shortId(order._id)}`}
                        value={paymentChoices[order._id] || order.paymentMethod || "cod"}
                        onChange={(event) => setPaymentChoices((choices) => ({
                          ...choices,
                          [order._id]: event.target.value,
                        }))}
                        disabled={savingOrderId !== null}
                      >
                        <option value="cod">Cash on delivery</option>
                        <option value="razorpay">Online payment (Razorpay)</option>
                        {order.paymentMethod === "upi" && <option value="upi" disabled>UPI (previous demo)</option>}
                        {order.paymentMethod === "card" && <option value="card" disabled>Card (previous demo)</option>}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="order-payment-save"
                      onClick={() => savePaymentChoice(order)}
                      disabled={savingOrderId !== null || (paymentChoices[order._id] || order.paymentMethod || "cod") === order.paymentMethod}
                    >
                      {savingOrderId === order._id ? "Saving…" : "Update option"}
                    </button>
                    <p className="payment-notice">Pay securely with UPI, cards, net banking, and other Razorpay methods.</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── AUTH MODAL ────────────────────────────────────────────────── */
function AuthModal({ mode, onClose, onSubmit, onGoogleSignIn, busy }) {
  const [view, setView] = useState(mode === "register" ? "register" : "login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const googleButton = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  console.log("Frontend Google ID:", googleClientId);

  useEffect(() => {
    setView(mode === "register" ? "register" : "login");
  }, [mode]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onClose]);

  useEffect(() => {
    if (!googleClientId || !googleButton.current) return undefined;
    let active = true;
    loadGoogleIdentity()
      .then(() => {
        if (!active || !googleButton.current) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => onGoogleSignIn(response.credential),
        });
        window.google.accounts.id.renderButton(googleButton.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: 354,
        });
      })
      .catch((error) => {
        if (active) onGoogleSignIn(null, error);
      });
    return () => { active = false; };
  }, [googleClientId, onGoogleSignIn]);

  const switchView = (nextView) => {
    setView(nextView);
    setShowPassword(false);
    setForm((current) => ({ ...current, name: "", password: "" }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(form, view);
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" onClick={onClose} aria-label="Close"><CloseIcon size={18} /></button>
        <span className="auth-mark"><BagIcon size={22} /></span>
        <h2 id="auth-title">{view === "login" ? "Welcome back" : "Create your account"}</h2>
        <p>{view === "login" ? "Sign in to check out and track your orders." : "It takes a few seconds, then you can start shopping."}</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {view === "register" && (
            <label>Your name<input autoComplete="name" minLength="2" maxLength="80" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          )}
          <label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label>Password
            <span className="password-field">
              <input type={showPassword ? "text" : "password"} autoComplete={view === "login" ? "current-password" : "new-password"} minLength="8" maxLength="128" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button>
            </span>
          </label>
          <button className="btn-primary auth-submit" disabled={busy}>{busy ? "One moment…" : view === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        {googleClientId
          ? <div className="google-signin" ref={googleButton} />
          : <>
              <button className="google-signin-fallback" type="button" disabled>
                <span className="google-g" aria-hidden="true">G</span>Continue with Google
              </button>
              <small className="google-signin-hint">Google sign-in needs to be configured before you can use it.</small>
            </>}
        <p className="auth-switch">
          {view === "login" ? "New around here?" : "Already have an account?"}
          <button type="button" onClick={() => switchView(view === "login" ? "register" : "login")}>{view === "login" ? "Create an account" : "Sign in"}</button>
        </p>
        <small className="auth-note">Your account details are kept private.</small>
      </section>
    </div>
  );
}

/* ─── APP ROOT ──────────────────────────────────────────────────── */
export default function App() {
  const [page, setPage] = useState("home");
  const [cart, setCart] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [theme, setTheme] = useState(getInitialTheme);
  const toastSequence = useRef(0);
  const lastToast = useRef({ message: "", time: 0 });

  useEffect(() => { applyTheme(theme); }, [theme]);
  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));

  const addToast = useCallback((message, type = "info") => {
    const now = Date.now();
    if (lastToast.current.message === message && now - lastToast.current.time < 1200) return;
    lastToast.current = { message, time: now };
    const id = ++toastSequence.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const refreshHomeProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const result = await fetchProducts();
      setProducts(result.data || []);
      setCatalogError("");
    } catch (error) {
      setProducts([]);
      setCatalogError(error.message || "Could not load products from the server.");
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser()
      .then((result) => setUser(result.data.user))
      .catch((error) => {
        if (error.status !== 401) addToast(error.message, "error");
      });
  }, [addToast]);

  // A declined order returns its stock, so refresh the shelves when entering the shop pages.
  useEffect(() => {
    if (page === "home") refreshHomeProducts();
  }, [page, refreshHomeProducts]);

  const openAccount = useCallback((mode) => {
    if (mode === "profile") {
      setPage("orders");
      return;
    }
    setAuthMode(mode);
  }, []);

  const handleAuthSubmit = async (form, mode) => {
    setAuthBusy(true);
    try {
      const result = mode === "register"
        ? await registerUser(form)
        : await loginUser({ email: form.email, password: form.password });
      setUser(result.data.user);
      setAuthMode("");
      addToast(`Welcome${mode === "register" ? " to ShopEasy" : " back"}, ${result.data.user.name.split(" ")[0]}!`, "success");
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = useCallback(async (credential, loadError) => {
    if (loadError) {
      addToast(loadError.message, "error");
      return;
    }
    if (!credential) {
      addToast("Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID in the client environment and GOOGLE_CLIENT_ID in the server environment.", "warning");
      return;
    }
    setAuthBusy(true);
    try {
      const result = await loginWithGoogle(credential);
      setUser(result.data.user);
      setAuthMode("");
      addToast(`Welcome back, ${result.data.user.name.split(" ")[0]}!`, "success");
    } catch (error) {
      addToast(error.message, "error");
    } finally {
      setAuthBusy(false);
    }
  }, [addToast]);

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
      setPage("home");
      addToast("You’ve been signed out.", "info");
    } catch (error) {
      addToast(error.message, "error");
    }
  };

  // One handler drives every "+" and "−" in the shop: add, increase, decrease, remove.
  const changeQty = useCallback((product, delta) => {
    const stock = Number.isFinite(product.stock) ? product.stock : 99;
    const current = cart.find((item) => item._id === product._id)?.qty || 0;
    const next = current + delta;
    if (delta > 0 && next > stock) {
      addToast("That’s all the stock currently available.", "warning");
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (next <= 0) return prev.filter((item) => item._id !== product._id);
      if (existing) return prev.map((item) => (item._id === product._id ? { ...item, qty: next } : item));
      return [...prev, { ...product, qty: next }];
    });
    if (current === 0 && delta > 0) addToast(`${product.name} added to cart.`, "success");
  }, [addToast, cart]);

  const cartQty = useMemo(
    () => Object.fromEntries(cart.map((item) => [item._id, item.qty])),
    [cart]
  );
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const selectCategory = (nextCategory) => {
    setSearch("");
    setCategory(nextCategory);
    setPage("products");
  };

  return (
    <div className="app">
      <Navbar
        cartCount={cartCount}
        page={page}
        setPage={setPage}
        user={user}
        onAccount={openAccount}
        onLogout={handleLogout}
        search={search}
        setSearch={setSearch}
        onCategory={selectCategory}
        category={category}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main className="main">
        {page === "home" && <HomePage products={products} loading={productsLoading} error={catalogError} setPage={setPage} setSearch={setSearch} setCategory={setCategory} cartQty={cartQty} onChangeQty={changeQty} onRetry={refreshHomeProducts} />}
        {page === "products" && <ProductsPage cartQty={cartQty} onChangeQty={changeQty} search={search} setSearch={setSearch} category={category} setCategory={setCategory} />}
        {page === "cart" && <CartPage cart={cart} setCart={setCart} addToast={addToast} setPage={setPage} user={user} onAccount={openAccount} />}
        {page === "orders" && <OrdersPage addToast={addToast} user={user} onAccount={openAccount} />}
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="logo-mark"><BagIcon size={18} /></span>
            <div><strong>ShopEasy</strong><p>Everyday shopping, made easy.</p></div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} ShopEasy</span><span>Delivery · Returns · Support</span></div>
        </div>
      </footer>
      <Toast toasts={toasts} />
      {authMode && <AuthModal mode={authMode} onClose={() => setAuthMode("")} onSubmit={handleAuthSubmit} onGoogleSignIn={handleGoogleSignIn} busy={authBusy} />}
    </div>
  );
}
