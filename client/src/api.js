const BASE = "/api";

const request = async (path, options = {}) => {
  const response = await fetch(`${BASE}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.message || (
      response.status >= 500
        ? "ShopEasy’s server is unavailable. Start the API server and try again."
        : "Something went wrong. Please try again."
    );
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
};

export const fetchProducts = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/products${query ? `?${query}` : ""}`);
};


export const registerUser = (userData) =>
  request("/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

export const loginUser = (credentials) =>
  request("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

export const loginWithGoogle = (credential) =>
  request("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });

export const fetchCurrentUser = () => request("/auth/me");

export const logoutUser = () =>
  request("/auth/logout", { method: "POST" });

export const placeOrder = (orderData) =>
  request("/orders", {
    method: "POST",
    body: JSON.stringify(orderData),
  });

export const createRazorpayOrder = (orderId) =>
  request(`/orders/${orderId}/razorpay-order`, { method: "POST" });

export const verifyRazorpayPayment = (paymentData) =>
  request("/orders/verify-payment", {
    method: "POST",
    body: JSON.stringify(paymentData),
  });

export const fetchOrders = () => request("/orders");

export const updateOrderPaymentMethod = (orderId, paymentMethod) =>
  request(`/orders/${orderId}/payment-method`, {
    method: "PATCH",
    body: JSON.stringify({ paymentMethod }),
  });

export const cancelOrder = (orderId) =>
  request(`/orders/${orderId}/cancel`, { method: "POST" });
