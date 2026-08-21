/**
 * RCForge API Layer
 * Backend-ready interface. Currently uses local data.
 * Switch baseURL when backend is deployed.
 */

const RCForgeAPI = {
  // Change this when backend is ready
  baseURL: '/api/v1',
  useLocalData: true,

  endpoints: {
    products: '/products',
    product: '/products/{id}',
    categories: '/categories',
    cart: '/cart',
    checkout: '/checkout',
    login: '/auth/login',
    register: '/auth/register',
    user: '/user/profile',
    orders: '/user/orders',
    search: '/search',
    newsletter: '/newsletter/subscribe',
    contact: '/contact',
    reviews: '/products/{id}/reviews',
    wishlist: '/user/wishlist',
    addresses: '/user/addresses',
    passwordReset: '/auth/password-reset',
    passwordUpdate: '/auth/password-update',
    verifyEmail: '/auth/verify-email'
  },

  // Generic request method
  async request(endpoint, options = {}) {
    if (this.useLocalData) {
      return this.localRequest(endpoint, options);
    }
    const url = this.baseURL + endpoint;
    const config = {
      headers: { 'Content-Type': 'application/json' },
      ...options
    };
    
    // Attach auth token if available
    const token = this.getToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    if (options.body) {
      config.body = JSON.stringify(options.body);
    }
    
    const response = await fetch(url, config);
    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(error.message || `API Error: ${response.status}`);
    }
    return response.json();
  },

  // Token management
  getToken() {
    return localStorage.getItem('rcforge_token');
  },
  setToken(token) {
    localStorage.setItem('rcforge_token', token);
  },
  clearToken() {
    localStorage.removeItem('rcforge_token');
  },
  isAuthenticated() {
    return !!this.getToken();
  },

  // ===== Local Data Handlers =====
  _productsCache: null,

  async loadProducts() {
    if (this._productsCache) return this._productsCache;
    try {
      const res = await fetch('/data/products.json');
      this._productsCache = await res.json();
      return this._productsCache;
    } catch (e) {
      console.error('Failed to load products:', e);
      return [];
    }
  },

  async localRequest(endpoint, options) {
    await new Promise(r => setTimeout(r, 80));

    // Products
    if (endpoint === '/products' && (!options.method || options.method === 'GET')) {
      const products = await this.loadProducts();
      let result = products;
      
      // Handle query params
      if (options.params) {
        const { category, subcategory, search, sort, limit, offset } = options.params;
        
        if (category) {
          result = result.filter(p => p.categorySlug === category || p.subcategorySlug === subcategory);
        }
        if (subcategory) {
          result = result.filter(p => p.subcategorySlug === subcategory);
        }
        if (search) {
          const q = search.toLowerCase();
          result = result.filter(p => 
            p.name.toLowerCase().includes(q) || 
            p.description.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
          );
        }
        
        if (sort) {
          switch (sort) {
            case 'price-asc': result.sort((a, b) => a.price - b.price); break;
            case 'price-desc': result.sort((a, b) => b.price - a.price); break;
            case 'rating': result.sort((a, b) => b.rating - a.rating); break;
            case 'newest': result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)); break;
          }
        }
        
        if (offset) result = result.slice(offset);
        if (limit) result = result.slice(0, limit);
      }
      
      return { products: result, total: (await this.loadProducts()).length };
    }

    // Single product
    const productMatch = endpoint.match(/\/products\/(.+)/);
    if (productMatch && !endpoint.includes('/reviews')) {
      const products = await this.loadProducts();
      const product = products.find(p => p.id === productMatch[1] || p.sku === productMatch[1]);
      if (!product) throw new Error('Product not found');
      return product;
    }

    // Product reviews
    const reviewMatch = endpoint.match(/\/products\/(.+)\/reviews/);
    if (reviewMatch) {
      return { reviews: [], total: 0 };
    }

    // Categories
    if (endpoint === '/categories') {
      const products = await this.loadProducts();
      const categories = {};
      products.forEach(p => {
        if (!categories[p.categorySlug]) {
          categories[p.categorySlug] = {
            slug: p.categorySlug,
            name: p.category,
            count: 0,
            subcategories: {}
          };
        }
        categories[p.categorySlug].count++;
        if (!categories[p.categorySlug].subcategories[p.subcategorySlug]) {
          categories[p.categorySlug].subcategories[p.subcategorySlug] = {
            slug: p.subcategorySlug,
            name: p.subcategory,
            count: 0
          };
        }
        categories[p.categorySlug].subcategories[p.subcategorySlug].count++;
      });
      return Object.values(categories).map(c => ({
        ...c,
        subcategories: Object.values(c.subcategories)
      }));
    }

    // Cart
    if (endpoint === '/cart' && options.method === 'POST') {
      const cart = this.getCart();
      const { productId, quantity, variant } = options.body;
      const variantKey = variant ? JSON.stringify(variant) : 'null';
      const existing = cart.find(item => item.productId === productId && (item.variantKey || 'null') === variantKey);
      if (existing) {
        existing.quantity += quantity;
      } else {
        const itemId = productId + '_' + variantKey.replace(/[^a-zA-Z0-9]/g, '_') + '_' + Date.now().toString(36);
        cart.push({ itemId, productId, quantity, variant, variantKey, addedAt: Date.now() });
      }
      this.saveCart(cart);
      return { success: true, cart };
    }

    if (endpoint === '/cart' && options.method === 'PUT') {
      const cart = this.getCart();
      const { itemId, quantity } = options.body;
      const item = cart.find(i => i.itemId === itemId || i.productId === itemId);
      if (item) {
        if (quantity <= 0) {
          const idx = cart.indexOf(item);
          cart.splice(idx, 1);
        } else {
          item.quantity = quantity;
        }
      }
      this.saveCart(cart);
      return { success: true, cart };
    }

    if (endpoint === '/cart' && options.method === 'DELETE') {
      this.saveCart([]);
      return { success: true };
    }

    if (endpoint === '/cart' && (!options.method || options.method === 'GET')) {
      return { cart: this.getCart() };
    }

    // Checkout
    if (endpoint === '/checkout' && options.method === 'POST') {
      const orderId = 'RCF-' + Date.now().toString(36).toUpperCase();
      const cart = this.getCart();
      const products = await this.loadProducts();
      const items = RCForgeCommerce.buildOrderItems(cart, products);
      const customer = RCForgeCommerce.sanitizeCustomerData(options.body?.customer || {});
      const quote = RCForgeCommerce.calculateQuote(items, customer.state);
      const order = {
        id: orderId,
        date: new Date().toISOString(),
        status: 'pending',
        items,
        customer,
        payment: { method: (options.body.payment || {}).method || 'card' },
        subtotal: quote.subtotal,
        tax: quote.tax,
        taxRate: quote.taxRate,
        shippingCost: quote.shipping,
        total: quote.total
      };
      // Save order to localStorage
      const orders = JSON.parse(localStorage.getItem('rcforge_orders') || '[]');
      orders.unshift(order);
      localStorage.setItem('rcforge_orders', JSON.stringify(orders));
      // Clear cart
      this.saveCart([]);
      return { success: true, orderId, message: 'Order received', order };
    }

    // Auth
    if (endpoint === '/auth/login' && options.method === 'POST') {
      const { email } = options.body;
      const token = 'local_' + btoa(email + Date.now());
      this.setToken(token);
      const user = { email, name: email.split('@')[0], id: 'usr_' + Date.now() };
      localStorage.setItem('rcforge_user', JSON.stringify(user));
      return { success: true, token, user };
    }

    if (endpoint === '/auth/register' && options.method === 'POST') {
      const { email, name } = options.body;
      const token = 'local_' + btoa(email + Date.now());
      this.setToken(token);
      const user = { email, name, id: 'usr_' + Date.now(), createdAt: new Date().toISOString() };
      localStorage.setItem('rcforge_user', JSON.stringify(user));
      return { success: true, token, user };
    }

    if (endpoint === '/user/profile' && options.method === 'GET') {
      const userStr = localStorage.getItem('rcforge_user');
      if (!userStr) throw new Error('Not authenticated');
      return JSON.parse(userStr);
    }

    if (endpoint === '/user/profile' && options.method === 'PUT') {
      const userStr = localStorage.getItem('rcforge_user');
      if (!userStr) throw new Error('Not authenticated');
      const user = JSON.parse(userStr);
      Object.assign(user, options.body);
      localStorage.setItem('rcforge_user', JSON.stringify(user));
      return { success: true, user };
    }

    if (endpoint === '/user/orders' && options.method === 'GET') {
      const ordersStr = localStorage.getItem('rcforge_orders');
      return { orders: ordersStr ? JSON.parse(ordersStr) : [] };
    }

    // Newsletter
    if (endpoint === '/newsletter/subscribe' && options.method === 'POST') {
      return { success: false, message: 'We’re unable to complete that request right now. Please contact support@orenvamercantile.com.' };
    }

    // Contact
    if (endpoint === '/contact' && options.method === 'POST') {
      return { success: false, message: 'We’re unable to complete that request right now. Please contact support@orenvamercantile.com.' };
    }

    // Search
    if (endpoint.startsWith('/search')) {
      const products = await this.loadProducts();
      const q = (options.params?.q || '').toLowerCase();
      const results = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
      return { results, total: results.length };
    }

    // Password reset
    if (endpoint === '/auth/password-reset' && options.method === 'POST') {
      return { success: false, message: 'We’re unable to complete that request right now. Please contact support@orenvamercantile.com.' };
    }

    // Wishlist
    if (endpoint === '/user/wishlist' && options.method === 'GET') {
      const wl = localStorage.getItem('rcforge_wishlist');
      return { wishlist: wl ? JSON.parse(wl) : [] };
    }
    if (endpoint === '/user/wishlist' && options.method === 'POST') {
      const wl = localStorage.getItem('rcforge_wishlist');
      const list = wl ? JSON.parse(wl) : [];
      const { productId } = options.body;
      if (!list.includes(productId)) list.push(productId);
      localStorage.setItem('rcforge_wishlist', JSON.stringify(list));
      return { success: true, wishlist: list };
    }

    return { success: false, message: 'Endpoint not found' };
  },

  // Cart helpers
  getCart() {
    try {
      return JSON.parse(localStorage.getItem('rcforge_cart') || '[]');
    } catch { return []; }
  },
  saveCart(cart) {
    localStorage.setItem('rcforge_cart', JSON.stringify(cart));
    this.updateCartCount();
  },
  updateCartCount() {
    const cart = this.getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }
};

// ===== Cart Store (shared) =====
const CartStore = {
  async add(productId, quantity = 1, variant = null) {
    return RCForgeAPI.request('/cart', {
      method: 'POST',
      body: { productId, quantity, variant }
    });
  },
  async update(itemId, quantity) {
    return RCForgeAPI.request('/cart', {
      method: 'PUT',
      body: { itemId, quantity }
    });
  },
  async remove(itemId) {
    return RCForgeAPI.request('/cart', {
      method: 'PUT',
      body: { itemId, quantity: 0 }
    });
  },
  async clear() {
    return RCForgeAPI.request('/cart', { method: 'DELETE' });
  },
  async get() {
    return RCForgeAPI.request('/cart', { method: 'GET' });
  },
  async getDetailed() {
    const { cart } = await this.get();
    const products = await RCForgeAPI.loadProducts();
    return cart.map(item => {
      const product = products.find(p => p.id === item.productId);
      return { ...item, product };
    }).filter(item => item.product);
  },
  async getCount() {
    const cart = this.getCartLocal();
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  },
  getCartLocal() {
    try {
      return JSON.parse(localStorage.getItem('rcforge_cart') || '[]');
    } catch { return []; }
  },
  async getTotal() {
    const items = await this.getDetailed();
    return items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }
};
