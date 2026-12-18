/* StyleStitch API Client */
(function (global) {
  const TOKEN_KEY = "stylestitch_token";

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function setToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  async function request(path, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    const token = getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(path, {
      method: options.method || "GET",
      headers,
      body:
        options.body && !(options.body instanceof FormData) && typeof options.body !== "string"
          ? JSON.stringify(options.body)
          : options.body,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data.detail || data.message || `Request failed (${res.status})`;
      throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
    }
    return data;
  }

  global.StyleStitchAPI = {
    getToken,
    setToken,
    getCategories: () => request("/api/categories"),
    getFabrics: (params = {}) => {
      const qs = new URLSearchParams();
      if (params.category && params.category !== "All") qs.set("category", params.category);
      if (params.shop_id) qs.set("shop_id", params.shop_id);
      if (params.featured !== undefined) qs.set("featured", String(params.featured));
      if (params.search) qs.set("search", params.search);
      const q = qs.toString();
      return request(`/api/fabrics${q ? `?${q}` : ""}`);
    },
    getShops: () => request("/api/shops"),
    getDesigns: (category) =>
      request(`/api/designs${category && category !== "All" ? `?category=${encodeURIComponent(category)}` : ""}`),
    getReviews: () => request("/api/reviews"),
    createReview: (payload) => request("/api/reviews", { method: "POST", body: payload }),

    register: (payload) => request("/api/auth/register", { method: "POST", body: payload }),
    login: (payload) => request("/api/auth/login", { method: "POST", body: payload }),
    getMe: () => request("/api/auth/me"),
    updateProfile: (payload) => request("/api/auth/profile", { method: "PUT", body: payload }),

    getMeasurements: () => request("/api/customer/measurements"),
    saveMeasurement: (payload) => request("/api/customer/measurements", { method: "POST", body: payload }),
    deleteMeasurement: (id) => request(`/api/customer/measurements/${id}`, { method: "DELETE" }),

    getAddresses: () => request("/api/customer/addresses"),
    saveAddress: (payload) => request("/api/customer/addresses", { method: "POST", body: payload }),
    deleteAddress: (id) => request(`/api/customer/addresses/${id}`, { method: "DELETE" }),

    getWishlist: () => request("/api/customer/wishlist"),
    toggleWishlist: (fabricId) => request(`/api/customer/wishlist/${fabricId}`, { method: "POST" }),

    getSavedDesigns: () => request("/api/customer/saved-designs"),
    saveDesign: (payload) => request("/api/customer/saved-designs", { method: "POST", body: payload }),
    deleteSavedDesign: (id) => request(`/api/customer/saved-designs/${id}`, { method: "DELETE" }),

    getCustomerOrders: () => request("/api/customer/orders"),
    getOrderDetail: (id) => request(`/api/orders/${id}`),
    estimateOrder: (payload) => request("/api/orders/estimate", { method: "POST", body: payload }),
    createPaymentIntent: (amount, method) =>
      request(`/api/payments/checkout-intent?amount=${encodeURIComponent(amount)}&method=${encodeURIComponent(method)}`, {
        method: "POST",
      }),
    placeOrder: (payload) => request("/api/orders", { method: "POST", body: payload }),

    getAiStatus: () => request("/api/ai/status"),
    generateAiDesign: (payload) => request("/api/ai/design-generate", { method: "POST", body: payload }),
    generateAiImage: (payload) => request("/api/ai/design-preview-image", { method: "POST", body: payload }),
    uploadReferenceImage: (file) => {
      const fd = new FormData();
      fd.append("file", file);
      return request("/api/uploads/reference", { method: "POST", body: fd });
    },

    getTailorShops: () => request("/api/tailor/shop"),
    saveTailorShop: (payload) => request("/api/tailor/shop", { method: "POST", body: payload }),
    getTailorFabrics: () => request("/api/tailor/fabrics"),
    createTailorFabric: (payload) => request("/api/tailor/fabrics", { method: "POST", body: payload }),
    addTailorFabricColor: (fabricId, payload) =>
      request(`/api/tailor/fabrics/${fabricId}/colors`, { method: "POST", body: payload }),
    updateTailorColorStock: (fabricId, colorId, payload) =>
      request(`/api/tailor/fabrics/${fabricId}/colors/${colorId}`, { method: "PATCH", body: payload }),
    getTailorOrders: () => request("/api/tailor/orders"),
    decideTailorOrder: (orderId, payload) =>
      request(`/api/tailor/orders/${orderId}/decision`, { method: "POST", body: payload }),
    updateTailorOrderStatus: (orderId, payload) =>
      request(`/api/tailor/orders/${orderId}/status`, { method: "PATCH", body: payload }),

    getAdminOverview: () => request("/api/admin/overview"),
    getAdminUsers: () => request("/api/admin/users"),
    getAdminShops: () => request("/api/admin/shops"),
    toggleShopVerify: (shopId) => request(`/api/admin/shops/${shopId}/verify`, { method: "PATCH" }),
    getAdminFabrics: () => request("/api/admin/fabrics"),
    getAdminOrders: () => request("/api/admin/orders"),
    getAdminReviews: () => request("/api/admin/reviews"),
    deleteAdminReview: (reviewId) => request(`/api/admin/reviews/${reviewId}`, { method: "DELETE" }),
  };
})(window);
