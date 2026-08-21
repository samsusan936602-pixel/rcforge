/**
 * RCForge Auth Module
 */

const Auth = {
  async login(email, password) {
    try {
      const result = await RCForgeAPI.request('/auth/login', {
        method: 'POST',
        body: { email, password }
      });
      if (result.success) {
        showToast('Welcome back!', 'success');
        setTimeout(() => window.location.href = '/account.html', 1000);
      }
      return result;
    } catch (e) {
      showToast(e.message || 'Login failed', 'error');
      throw e;
    }
  },

  async register(name, email, password) {
    try {
      const result = await RCForgeAPI.request('/auth/register', {
        method: 'POST',
        body: { name, email, password }
      });
      if (result.success) {
        showToast('Account created!', 'success');
        setTimeout(() => window.location.href = '/account.html', 1000);
      }
      return result;
    } catch (e) {
      showToast(e.message || 'Registration failed', 'error');
      throw e;
    }
  },

  logout() {
    RCForgeAPI.clearToken();
    localStorage.removeItem('rcforge_user');
    showToast('Logged out', 'success');
    setTimeout(() => window.location.href = '/index.html', 800);
  },

  async getProfile() {
    return RCForgeAPI.request('/user/profile', { method: 'GET' });
  },

  async updateProfile(data) {
    return RCForgeAPI.request('/user/profile', { method: 'PUT', body: data });
  },

  async requestPasswordReset(email) {
    return RCForgeAPI.request('/auth/password-reset', {
      method: 'POST',
      body: { email }
    });
  }
};

// ===== Login Form Handler =====
function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.querySelector('[name="email"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    
    if (!email || !password) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    
    if (password.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    
    try {
      await Auth.login(email, password);
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });
}

// ===== Register Form Handler =====
function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.querySelector('[name="name"]').value.trim();
    const email = form.querySelector('[name="email"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    const confirm = form.querySelector('[name="confirm"]').value;
    const agree = form.querySelector('[name="agree"]').checked;
    
    if (!name || !email || !password) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    
    if (password.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    
    if (password !== confirm) {
      showToast('Passwords do not match', 'error');
      return;
    }
    
    if (!agree) {
      showToast('Please accept the Terms of Service', 'error');
      return;
    }
    
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Creating account...';
    
    try {
      await Auth.register(name, email, password);
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
}

// ===== Account Page =====
async function initAccountPage() {
  const page = document.getElementById('accountPage');
  if (!page) return;
  
  if (!RCForgeAPI.isAuthenticated()) {
    window.location.href = '/login.html';
    return;
  }
  
  try {
    const user = await Auth.getProfile();
    document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = user.name || user.email);
    document.querySelectorAll('[data-user-email]').forEach(el => el.textContent = user.email);
    
    // Load orders
    const { orders } = await RCForgeAPI.request('/user/orders', { method: 'GET' });
    const ordersContainer = document.getElementById('ordersList');
    if (ordersContainer) {
      if (orders.length === 0) {
        ordersContainer.innerHTML = `
          <div class="empty-state">
            <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
            <h3>No orders yet</h3>
            <p>Start building your RC setup.</p>
            <a href="/shop.html" class="btn btn-primary btn-sm">Shop Now</a>
          </div>
        `;
      } else {
        ordersContainer.innerHTML = orders.map(order => `
          <div class="order-card">
            <div class="order-header">
              <span class="order-num">${order.id}</span>
              <span class="order-date">${new Date(order.date).toLocaleDateString()}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span class="order-status status-${order.status || 'processing'}">${order.status || 'Processing'}</span>
              <span style="font-family: var(--font-display); font-size: 1.1rem; color: var(--white);">$${(order.total || 0).toFixed(2)}</span>
            </div>
          </div>
        `).join('');
      }
    }
  } catch (e) {
    showToast('Failed to load account data', 'error');
  }
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  initLoginForm();
  initRegisterForm();
  initAccountPage();
});