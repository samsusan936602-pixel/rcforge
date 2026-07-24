/**
 * RCForge Main Application
 */

// ===== Navbar Scroll Effect =====
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  
  let lastScroll = 0;
  window.addEventListener('scroll', () => {
    const scroll = window.pageYOffset;
    
    if (scroll > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    
    // Scroll progress
    const progress = document.getElementById('scrollProgress');
    if (progress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = (scroll / docHeight) * 100;
      progress.style.width = pct + '%';
    }
    
    lastScroll = scroll;
  }, { passive: true });
}

// ===== Mobile Menu =====
function toggleMobileMenu() {
  const toggle = document.querySelector('.navbar-toggle');
  const menu = document.querySelector('.mobile-menu');
  if (toggle) toggle.classList.toggle('active');
  if (menu) menu.classList.toggle('active');
  const isOpen = menu?.classList.contains('active') || false;
  toggle?.setAttribute('aria-expanded', String(isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

// ===== Scroll Reveal =====
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  
  document.querySelectorAll('.scroll-reveal, .fade-in').forEach(el => {
    observer.observe(el);
  });
}

// ===== Counter Animation =====
function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.counter);
        const duration = 2000;
        const start = performance.now();
        
        function update(now) {
          const elapsed = now - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.floor(eased * target).toLocaleString();
          if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  
  counters.forEach(c => observer.observe(c));
}

// ===== Product Grid Rendering =====
function renderProductCard(product) {
  const rating = Math.round(product.rating);
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const badgeMap = {'Best Seller': 'badge-bestseller', 'New': 'badge-new', 'Sale': 'badge-sale', 'Bundle': 'badge-bundle'};
  const badge = product.badge ? `<span class="product-badge ${badgeMap[product.badge] || 'badge-bestseller'}">${product.badge}</span>` : '';
  const oldPrice = product.oldPrice ? `<span class="old-price">$${product.oldPrice.toFixed(2)}</span>` : '';
  const img = product.images?.[0] || '/assets/images/products/rcf_rcf_001.jpg';
  const img2 = product.images?.[1] || img;
  
  const wishlist = JSON.parse(localStorage.getItem('rcforge_wishlist') || '[]');
  const inWishlist = wishlist.includes(product.id);
  
  return `
    <div class="product-card scroll-reveal" data-product-id="${product.id}">
      <div class="product-img-wrap zoom-hover">
        ${badge}
        <button class="wishlist-btn ${inWishlist ? 'active' : ''}" onclick="toggleWishlist('${product.id}', this, event)" title="Add to wishlist" aria-label="Add to wishlist">
          <svg width="18" height="18" fill="${inWishlist ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
        </button>
        <a href="/product.html?id=${product.id}">
          <img src="${img}" alt="${product.name}" loading="lazy">
        </a>
        <div class="product-quick-add">
          <button class="btn btn-primary btn-sm btn-block" onclick="quickAddToCart('${product.id}')">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            Quick Add
          </button>
        </div>
      </div>
      <div class="product-info">
        <div class="product-cat">${product.category}</div>
        <h4 class="product-name"><a href="/product.html?id=${product.id}">${product.name}</a></h4>
        <div class="product-rating">
          <span class="stars">${stars}</span>
          <span class="review-count">(${product.reviewCount || 0})</span>
        </div>
        <div class="product-price">
          <span class="price">$${product.price.toFixed(2)}</span>
          ${oldPrice}
        </div>
      </div>
    </div>
  `;
}

// ===== Quick Add to Cart =====
async function quickAddToCart(productId) {
  try {
    await CartStore.add(productId, 1);
    showToast('Added to cart!', 'success');
    RCForgeAPI.updateCartCount();
  } catch (e) {
    showToast('Failed to add item', 'error');
  }
}

// ===== Toast Notification =====
function showToast(message, type = 'success') {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  
  toast.className = 'toast' + (type === 'error' ? ' error' : '');
  const icon = type === 'error' 
    ? '<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'
    : '<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
  
  toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-msg">${message}</span>`;
  
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// ===== Cart Drawer =====
function toggleCartDrawer() {
  const drawer = document.querySelector('.cart-drawer');
  const overlay = document.querySelector('.cart-overlay');
  if (!drawer) {
    window.location.href = '/cart.html';
    return;
  }
  drawer.classList.toggle('open');
  overlay?.classList.toggle('show');
  document.body.style.overflow = drawer.classList.contains('open') ? 'hidden' : '';
  if (drawer.classList.contains('open')) renderCartDrawer();
}

async function renderCartDrawer() {
  const body = document.querySelector('.cart-drawer-body');
  const footer = document.querySelector('.cart-drawer-footer');
  if (!body) return;
  
  const items = await CartStore.getDetailed();
  
  if (items.length === 0) {
    body.innerHTML = `
      <div class="empty-state">
        <svg width="64" height="64" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
        <h3>Your cart is empty</h3>
        <p>Browse our gear and start building.</p>
        <a href="/shop.html" class="btn btn-primary btn-sm">Shop Now</a>
      </div>
    `;
    if (footer) footer.style.display = 'none';
    return;
  }
  
  const total = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  
  body.innerHTML = items.map(item => `
    <div class="cart-item" style="grid-template-columns: 60px 1fr auto;">
      <div class="cart-item-img">
        <img src="${item.product.images?.[0] || ''}" alt="${item.product.name}">
      </div>
      <div class="cart-item-info">
        <h4>${item.product.name}</h4>
        <div class="item-cat">${item.product.category}</div>
        ${item.variant ? `<div style="font-size:0.7rem;color:var(--aluminum);margin-top:2px;">${item.variant.label}: ${item.variant.value}</div>` : ''}
        <div class="qty-selector" style="margin-top: 8px;">
          <button class="qty-btn" onclick="updateDrawerQty('${item.itemId}', ${item.quantity - 1})" aria-label="Decrease">−</button>
          <input class="qty-input" type="number" value="${item.quantity}" readonly aria-label="Quantity">
          <button class="qty-btn" onclick="updateDrawerQty('${item.itemId}', ${item.quantity + 1})" aria-label="Increase">+</button>
        </div>
      </div>
      <div style="text-align: right;">
        <div class="cart-item-price">$${(item.product.price * item.quantity).toFixed(2)}</div>
        <button class="cart-item-remove" onclick="removeDrawerItem('${item.itemId}')" style="margin-top: 8px;" aria-label="Remove">
          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"/></svg>
        </button>
      </div>
    </div>
  `).join('');
  
  if (footer) {
    footer.style.display = 'block';
    footer.innerHTML = `
      <div class="summary-row">
        <span>Subtotal</span>
        <span>$${total.toFixed(2)}</span>
      </div>
      <div class="summary-row">
        <span>Shipping</span>
        <span style="color: var(--neon-green);">FREE</span>
      </div>
      <div class="summary-row total">
        <span>Total</span>
        <span class="amount">$${total.toFixed(2)}</span>
      </div>
      <a href="/checkout.html" class="btn btn-primary btn-block" style="margin-top: 16px;">Checkout</a>
      <a href="/cart.html" class="btn btn-outline btn-block" style="margin-top: 8px;">View Cart</a>
    `;
  }
}

async function updateDrawerQty(itemId, qty) {
  if (qty <= 0) {
    await CartStore.remove(itemId);
  } else {
    await CartStore.update(itemId, qty);
  }
  RCForgeAPI.updateCartCount();
  renderCartDrawer();
}

async function removeDrawerItem(itemId) {
  await CartStore.remove(itemId);
  RCForgeAPI.updateCartCount();
  renderCartDrawer();
}

// ===== URL Params =====
function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

// ===== Format Price =====
function formatPrice(cents) {
  return (cents / 100).toFixed(2);
}

// ===== Payment Method Badges =====
const PAYMENT_METHODS = Object.freeze({
  visa: {
    label: 'Visa',
    src: '/assets/images/payments/visa.svg'
  },
  mastercard: {
    label: 'Mastercard',
    src: '/assets/images/payments/mastercard.svg'
  },
  amex: {
    label: 'American Express',
    src: '/assets/images/payments/american-express.svg'
  },
  discover: {
    label: 'Discover',
    src: '/assets/images/payments/discover.svg'
  },
  paypal: {
    label: 'PayPal',
    src: '/assets/images/payments/paypal.svg'
  },
  applepay: {
    label: 'Apple Pay',
    src: '/assets/images/payments/apple-pay.svg'
  },
  googlepay: {
    label: 'Google Pay',
    src: '/assets/images/payments/google-pay.svg'
  }
});

function getConfiguredPaymentMethods(configured = globalThis.RCForgeConfig?.paymentMethods) {
  if (!Array.isArray(configured)) return [];

  return configured
    .filter(method => Object.hasOwn(PAYMENT_METHODS, method))
    .map(method => ({ key: method, ...PAYMENT_METHODS[method] }));
}

function renderPaymentIcons() {
  const methods = getConfiguredPaymentMethods();
  const isDemo = globalThis.RCForgeConfig?.demoMode === true;

  document.querySelectorAll('[data-payment-icons]').forEach(container => {
    container.replaceChildren();
    container.hidden = methods.length === 0 && !isDemo;
    if (container.hidden) return;

    if (methods.length > 0) {
      const list = document.createElement('ul');
      list.className = 'payment-list';
      list.setAttribute('aria-label', 'Payment methods shown in this demo');

      methods.forEach(method => {
        const item = document.createElement('li');
        item.className = 'payment-icon';

        const image = document.createElement('img');
        image.src = method.src;
        image.alt = method.label;
        image.width = 48;
        image.height = 30;
        image.loading = 'lazy';
        image.decoding = 'async';

        item.appendChild(image);
        list.appendChild(item);
      });

      container.appendChild(list);
    }

    if (isDemo) {
      const note = document.createElement('p');
      note.className = 'payment-demo-note';
      note.textContent = 'Payment UI preview — no payment is processed.';
      container.appendChild(note);
    }
  });
}

// ===== Cookie Consent =====
function showCookieConsent() {
  const banner = document.createElement('div');
  banner.id = 'cookieConsent';
  banner.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:var(--graphite);border-top:1px solid var(--steel);padding:20px;z-index:4000;display:flex;align-items:center;gap:20px;flex-wrap:wrap;justify-content:center;';
  banner.innerHTML = `
    <p style="font-size:0.85rem;color:var(--chrome);margin:0;max-width:600px;">
      Optional analytics cookies load only if you choose Accept. Essential browser storage supports demo cart and account features. See our
      <a href="/policies/cookie.html" style="color:var(--racing-red);text-decoration:underline;">Cookie Policy</a>.
    </p>
    <button class="btn btn-primary btn-sm" onclick="acceptCookies()">Accept</button>
    <button class="btn btn-outline btn-sm" onclick="declineCookies()">Decline</button>
  `;
  document.body.appendChild(banner);
}

function acceptCookies() {
  localStorage.setItem('rcforge_cookie_consent', 'accepted');
  document.getElementById('cookieConsent')?.remove();
  if (typeof initAnalytics === 'function') initAnalytics();
}

function declineCookies() {
  localStorage.setItem('rcforge_cookie_consent', 'declined');
  document.getElementById('cookieConsent')?.remove();
}

// ===== Wishlist =====
function toggleWishlist(productId, btn, ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  const wishlist = JSON.parse(localStorage.getItem('rcforge_wishlist') || '[]');
  const idx = wishlist.indexOf(productId);
  if (idx > -1) {
    wishlist.splice(idx, 1);
    btn.classList.remove('active');
    btn.querySelector('svg').setAttribute('fill', 'none');
    btn.setAttribute('aria-label', 'Add to wishlist');
    showToast('Removed from wishlist', 'success');
  } else {
    wishlist.push(productId);
    btn.classList.add('active');
    btn.querySelector('svg').setAttribute('fill', 'currentColor');
    btn.setAttribute('aria-label', 'Remove from wishlist');
    showToast('Added to wishlist!', 'success');
  }
  localStorage.setItem('rcforge_wishlist', JSON.stringify(wishlist));
}

// ===== Search =====
function toggleSearch() {
  const search = document.querySelector('.navbar-search');
  const input = document.querySelector('.navbar-search-input');
  const results = document.querySelector('.search-results');
  if (!search) return;
  search.classList.toggle('active');
  if (search.classList.contains('active')) {
    input?.focus();
  } else {
    results?.classList.remove('show');
    if (input) input.value = '';
  }
}

let searchTimeout = null;
function handleSearchInput(value) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(async () => {
    const results = document.querySelector('.search-results');
    if (!results) return;
    if (!value || value.length < 2) {
      results.classList.remove('show');
      return;
    }
    const { results: products } = await RCForgeAPI.request('/search', {
      params: { q: value }
    });
    if (!products || products.length === 0) {
      results.innerHTML = '<div class="search-no-results">No products found</div>';
      results.classList.add('show');
      return;
    }
    results.innerHTML = products.slice(0, 8).map(p => `
      <a href="/product.html?id=${p.id}" class="search-result-item" onclick="closeSearch()">
        <img src="${p.images?.[0] || ''}" alt="${p.name}">
        <div class="search-result-info">
          <div class="search-result-name">${p.name}</div>
          <div class="search-result-cat">${p.category}</div>
        </div>
        <div class="search-result-price">$${p.price.toFixed(2)}</div>
      </a>
    `).join('');
    results.classList.add('show');
  }, 300);
}

function closeSearch() {
  const search = document.querySelector('.navbar-search');
  const results = document.querySelector('.search-results');
  const input = document.querySelector('.navbar-search-input');
  search?.classList.remove('active');
  results?.classList.remove('show');
  if (input) input.value = '';
}

// ===== Demo Disclosure =====
function showDemoBanner() {
  if (!globalThis.RCForgeConfig?.demoMode) return;
  if (document.querySelector('.demo-site-banner')) return;

  const main = document.querySelector('main');
  if (!main) return;

  const banner = document.createElement('div');
  banner.className = 'demo-site-banner';
  banner.setAttribute('role', 'status');
  banner.textContent = 'Demo storefront — no real orders, payments, messages, privacy requests, warranties, or shipments are processed. Policies and contact details are placeholders pending operator verification.';
  main.prepend(banner);
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  showDemoBanner();
  initNavbar();
  initScrollReveal();
  initCounters();
  RCForgeAPI.updateCartCount();
  renderPaymentIcons();
  
  // Close mobile menu on link click
  document.querySelectorAll('.mobile-menu a').forEach(a => {
    a.addEventListener('click', () => {
      const menu = document.querySelector('.mobile-menu');
      const toggle = document.querySelector('.navbar-toggle');
      menu?.classList.remove('active');
      toggle?.classList.remove('active');
      toggle?.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
  
  // Cart overlay click
  document.querySelector('.cart-overlay')?.addEventListener('click', toggleCartDrawer);
  
  // Auth link update
  if (RCForgeAPI.isAuthenticated()) {
    document.querySelectorAll('[data-auth-link]').forEach(el => {
      el.href = '/account.html';
      el.setAttribute('title', 'My Account');
    });
  }
  
  // Cookie consent banner
  if (!localStorage.getItem('rcforge_cookie_consent')) {
    showCookieConsent();
  }
});
