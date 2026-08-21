/**
 * RCForge Cart Module
 */

// ===== Cart Page =====
async function initCartPage() {
  const container = document.getElementById('cartItems');
  if (!container) return;
  
  await renderCartPage();
}

async function renderCartPage() {
  const container = document.getElementById('cartItems');
  const summary = document.getElementById('cartSummary');
  if (!container) return;
  
  const items = await CartStore.getDetailed();
  
  if (items.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="64" height="64" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
        <h3>Your cart is empty</h3>
        <p>Browse our gear and start building.</p>
        <a href="/shop.html" class="btn btn-primary">Shop Now</a>
      </div>
    `;
    if (summary) summary.style.display = 'none';
    return;
  }
  
  container.innerHTML = items.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">
        <img src="${item.product.images?.[0] || ''}" alt="${item.product.name}">
      </div>
      <div class="cart-item-info">
        <h4><a href="/product.html?id=${item.product.id}" style="color: inherit;">${item.product.name}</a></h4>
        <div class="item-cat">${item.product.category} · ${item.product.sku}</div>
        ${item.variant ? `<div style="font-size: 0.75rem; color: var(--aluminum); margin-top: 4px;">${item.variant.label}: ${item.variant.value}</div>` : ''}
      </div>
      <div class="qty-selector">
        <button class="qty-btn" onclick="updateCartQty('${item.itemId}', ${item.quantity - 1})" aria-label="Decrease quantity">−</button>
        <input class="qty-input" type="number" value="${item.quantity}" readonly aria-label="Quantity">
        <button class="qty-btn" onclick="updateCartQty('${item.itemId}', ${item.quantity + 1})" aria-label="Increase quantity">+</button>
      </div>
      <div class="cart-item-price">$${(item.product.price * item.quantity).toFixed(2)}</div>
      <button class="cart-item-remove" onclick="removeCartItem('${item.itemId}')" aria-label="Remove item">
        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"/></svg>
      </button>
    </div>
  `).join('');
  
  const quoteItems = items.map(item => ({
    price: item.product.price,
    quantity: item.quantity
  }));
  const quote = RCForgeCommerce.calculateQuote(quoteItems, '');
  
  if (summary) {
    summary.style.display = 'block';
    summary.innerHTML = `
      <h3>Order Summary</h3>
      <div class="summary-row">
        <span>Subtotal (${items.length} items)</span>
        <span>$${quote.subtotal.toFixed(2)}</span>
      </div>
      <div class="summary-row">
        <span>Shipping</span>
        <span style="color: ${quote.shipping === 0 ? 'var(--neon-green)' : 'var(--white)'};">${quote.shipping === 0 ? 'FREE' : '$' + quote.shipping.toFixed(2)}</span>
      </div>
      <div class="summary-row">
        <span>Estimated tax</span>
        <span>At checkout</span>
      </div>
      <div class="summary-row" style="font-size: 0.7rem; color: var(--ash); border: none; padding: 2px 0;">
        <span></span>
        <span>Select a state at checkout for an estimate</span>
      </div>
      <div class="summary-row total">
        <span>Estimated total</span>
        <span class="amount">$${quote.total.toFixed(2)}</span>
      </div>
      <a href="/checkout.html" class="btn btn-primary btn-block" style="margin-top: 20px;">Proceed to Checkout</a>
      <a href="/shop.html" class="btn btn-outline btn-block" style="margin-top: 8px;">Continue Shopping</a>
    `;
  }
}

async function updateCartQty(itemId, qty) {
  if (qty <= 0) {
    await CartStore.remove(itemId);
  } else {
    await CartStore.update(itemId, qty);
  }
  RCForgeAPI.updateCartCount();
  renderCartPage();
}

async function removeCartItem(itemId) {
  await CartStore.remove(itemId);
  RCForgeAPI.updateCartCount();
  renderCartPage();
  showToast('Item removed', 'success');
}

// ===== Checkout Page =====
async function initCheckoutPage() {
  const page = document.getElementById('checkoutPage');
  if (!page) return;
  
  const items = await CartStore.getDetailed();
  if (items.length === 0) {
    window.location.href = '/cart.html';
    return;
  }

  const form = document.getElementById('checkoutForm');
  const stateSelect = form?.querySelector('[name="state"]');

  renderCheckoutSummary(items, stateSelect?.value || '');

  stateSelect?.addEventListener('change', () => {
    renderCheckoutSummary(items, stateSelect.value);
  });

  document.querySelectorAll('[name="paymentMethod"]').forEach(input => {
    input.addEventListener('change', () => {
      document.querySelectorAll('.payment-method').forEach(label => {
        const radio = label.querySelector('[name="paymentMethod"]');
        label.classList.toggle('active', Boolean(radio?.checked));
      });
    });
  });

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Processing...';
      
      try {
        const result = await RCForgeAPI.request('/checkout', {
          method: 'POST',
          body: {
            customer: getCustomerData(form),
            payment: {
              method: form.querySelector('[name="paymentMethod"]:checked')?.value || 'card'
            }
          }
        });

        if (result.success) {
          showToast('Order received. Order #' + result.orderId, 'success');
          RCForgeAPI.updateCartCount();
          setTimeout(() => {
            window.location.href = '/thank-you.html?order=' + encodeURIComponent(result.orderId);
          }, 600);
        } else {
          throw new Error(result.message || 'We’re unable to complete that request right now. Please contact support@orenvamercantile.com.');
        }
      } catch (e) {
        showToast('Checkout failed: ' + e.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Place order';
      }
    });
  }
}

function renderCheckoutSummary(items, state) {
  const summary = document.getElementById('checkoutSummary');
  if (!summary) return;

  const quoteItems = items.map(item => ({
    price: item.product.price,
    quantity: item.quantity
  }));
  const quote = RCForgeCommerce.calculateQuote(quoteItems, state);
  const taxLabel = state
    ? `Estimated tax (${(quote.taxRate * 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%)`
    : 'Estimated tax (select state)';

  summary.innerHTML = `
    <h3>Order Summary</h3>
    ${items.map(item => `
      <div class="checkout-summary-item">
        <div class="cart-item-img" style="width: 50px; height: 50px;">
          <img src="${item.product.images?.[0] || ''}" alt="${item.product.name}">
        </div>
        <div class="checkout-summary-info">
          <div>${item.product.name}</div>
          <span>Qty: ${item.quantity}${item.variant ? ' · ' + item.variant.label + ': ' + item.variant.value : ''}</span>
        </div>
        <div class="checkout-summary-price">$${(item.product.price * item.quantity).toFixed(2)}</div>
      </div>
    `).join('')}
    <div class="summary-row" style="margin-top: 16px;">
      <span>Subtotal</span>
      <span>$${quote.subtotal.toFixed(2)}</span>
    </div>
    <div class="summary-row">
      <span>Standard shipping</span>
      <span style="color: ${quote.shipping === 0 ? 'var(--neon-green)' : 'var(--white)'};">${quote.shipping === 0 ? 'FREE' : '$' + quote.shipping.toFixed(2)}</span>
    </div>
    <div class="summary-row">
      <span>${taxLabel}</span>
      <span>$${quote.tax.toFixed(2)}</span>
    </div>
    <div class="summary-row total">
      <span>Order total</span>
      <span class="amount">$${quote.total.toFixed(2)}</span>
    </div>
  `;
}

function getCustomerData(form) {
  const data = {};
  form.querySelectorAll('input, select').forEach(input => {
    if (input.name && input.name !== 'paymentMethod') {
      data[input.name] = input.value;
    }
  });
  return RCForgeCommerce.sanitizeCustomerData(data);
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  initCartPage();
  initCheckoutPage();
});
