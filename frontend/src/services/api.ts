const API = '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Request failed');
  return data.data;
}

export const api = {
  auth: {
    register: (body: object) => request<{ user: object; token: string }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body: object) => request<{ user: object; token: string }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request<{ user: object }>('/auth/me'),
    updateProfile: (body: object) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),
    changePassword: (body: object) => request('/auth/change-password', { method: 'POST', body: JSON.stringify(body) }),
    forgotPassword: (email: string) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    deleteAccount: () => request('/auth/account', { method: 'DELETE' }),
  },
  products: {
    list: (params?: Record<string, string>) => {
      const q = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ products: Product[]; total: number }>(`/products${q}`);
    },
    get: (id: string) => request<{ product: ProductDetail }>(`/products/${id}`),
    bestsellers: () => request<{ products: Product[] }>('/products/bestsellers'),
    search: (q: string) => request<{ suggestions: Product[] }>(`/products/search/suggestions?q=${q}`),
  },
  categories: {
    list: () => request<{ categories: Category[] }>('/categories'),
  },
  cart: {
    get: () => request<{ cart: Cart }>('/cart'),
    add: (body: object) => request('/cart/items', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, quantity: number) => request(`/cart/items/${id}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
    remove: (id: string) => request(`/cart/items/${id}`, { method: 'DELETE' }),
    clear: () => request('/cart', { method: 'DELETE' }),
  },
  orders: {
    list: (page = 1) => request<{ orders: Order[]; total: number }>(`/orders?page=${page}`),
    get: (id: string) => request<{ order: Order }>(`/orders/${id}`),
    create: (body: object) => request<{ order: Order }>('/orders', { method: 'POST', body: JSON.stringify(body) }),
    reorder: (id: string) => request(`/orders/${id}/reorder`, { method: 'POST' }),
    validatePricing: (body: object) => request('/orders/validate-pricing', { method: 'POST', body: JSON.stringify(body) }),
    initiatePayment: (orderId: string) => request('/orders/payment/initiate', { method: 'POST', body: JSON.stringify({ orderId }) }),
    verifyPayment: (body: object) => request('/orders/payment/verify', { method: 'POST', body: JSON.stringify(body) }),
    coupons: () => request<{ coupons: Coupon[] }>('/orders/coupons/available'),
  },
  addresses: {
    list: () => request<{ addresses: Address[] }>('/addresses'),
    create: (body: object) => request('/addresses', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: object) => request(`/addresses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request(`/addresses/${id}`, { method: 'DELETE' }),
    checkDelivery: (pincode: string) => request<{ available: boolean }>('/addresses/check-delivery', { method: 'POST', body: JSON.stringify({ pincode }) }),
  },
  favorites: {
    list: () => request<{ favorites: Favorite[] }>('/favorites'),
    add: (productId: string) => request(`/favorites/${productId}`, { method: 'POST' }),
    remove: (productId: string) => request(`/favorites/${productId}`, { method: 'DELETE' }),
  },
  notifications: {
    list: () => request<{ notifications: Notification[] }>('/notifications'),
    markRead: (id: string) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () => request('/notifications/read-all', { method: 'POST' }),
  },
  settings: {
    get: () => request<{ settings: RestaurantSettings }>('/settings'),
  },
  admin: {
    dashboard: () => request('/admin/dashboard'),
    analytics: (days = 30) => request(`/admin/analytics?days=${days}`),
    orders: (params?: Record<string, string>) => {
      const q = params ? '?' + new URLSearchParams(params).toString() : '';
      return request(`/admin/orders${q}`);
    },
    updateOrderStatus: (id: string, status: string) => request(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    categories: () => request('/admin/categories'),
    createCategory: (body: object) => request('/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
    updateCategory: (id: string, body: object) => request(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteCategory: (id: string) => request(`/admin/categories/${id}`, { method: 'DELETE' }),
    products: (params?: Record<string, string>) => {
      const q = params ? '?' + new URLSearchParams(params).toString() : '';
      return request(`/admin/products${q}`);
    },
    createProduct: (body: object) => request('/admin/products', { method: 'POST', body: JSON.stringify(body) }),
    updateProduct: (id: string, body: object) => request(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteProduct: (id: string) => request(`/admin/products/${id}`, { method: 'DELETE' }),
    customers: (page = 1) => request(`/admin/customers?page=${page}`),
    coupons: () => request('/admin/coupons'),
    createCoupon: (body: object) => request('/admin/coupons', { method: 'POST', body: JSON.stringify(body) }),
    updateCoupon: (id: string, body: object) => request(`/admin/coupons/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteCoupon: (id: string) => request(`/admin/coupons/${id}`, { method: 'DELETE' }),
    settings: () => request('/admin/settings'),
    updateSettings: (body: object) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(body) }),
    auditLogs: () => request('/admin/audit-logs'),
  },
};

export interface Product {
  id: string; name: string; slug: string; description: string; basePrice: number;
  image?: string; isVegetarian: boolean; isSpicy: boolean; isBestseller: boolean;
  isNew: boolean; rating: number; category?: Category;
}

export interface ProductDetail extends Product {
  ingredients?: string;
  customizationGroups: CustomizationGroup[];
}

export interface CustomizationGroup {
  id: string; name: string; required: boolean; minSelections: number; maxSelections: number;
  options: CustomizationOption[];
}

export interface CustomizationOption {
  id: string; name: string; additionalPrice: number;
}

export interface Category {
  id: string; name: string; description?: string; icon?: string; image?: string;
  _count?: { products: number };
}

export interface Cart {
  id: string; items: CartItem[]; subtotal?: number;
}

export interface CartItem {
  id: string; productId: string; quantity: number; unitPrice: number;
  product: Product;
  customizations: { option: CustomizationOption & { group: { name: string } }; price: number }[];
}

export interface Order {
  id: string; orderNumber: string; subtotal: number; deliveryFee: number;
  discount: number; tax: number; total: number; orderStatus: string;
  paymentStatus: string; paymentMethod: string; createdAt: string;
  estimatedDelivery?: number; addressSnapshot: string;
  items: OrderItem[];
}

export interface OrderItem {
  id: string; productNameSnapshot: string; unitPrice: number; quantity: number;
  customizations: { nameSnapshot: string; price: number }[];
}

export interface Address {
  id: string; name: string; phone: string; house: string; street: string;
  area: string; city: string; state: string; pincode: string; landmark?: string;
  type: string; isDefault: boolean;
}

export interface Coupon {
  id: string; code: string; type: string; value: number; minimumOrder: number;
  maximumDiscount?: number; isFirstOrder?: boolean;
}

export interface Favorite {
  id: string; product: Product;
}

export interface Notification {
  id: string; title: string; message: string; type: string; readAt?: string; createdAt: string;
}

export interface RestaurantSettings {
  restaurantName: string; phone: string; email: string; description?: string;
  acceptOrders: boolean; minOrderAmount: number; deliveryFee: number;
  freeDeliveryThreshold: number; estimatedDeliveryMins: number;
  codEnabled: boolean; onlinePaymentEnabled: boolean; taxRate: number;
  isOpen: boolean; nextOpen?: string;
}

export function formatPrice(n: number) { return `₹${Math.round(n)}`; }
