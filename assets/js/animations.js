/**
 * RCForge Animation Controller
 */

// ===== Particle System =====
function createParticles(container, count = 12) {
  if (!container) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'particle';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDelay = Math.random() * 8 + 's';
    p.style.animationDuration = (6 + Math.random() * 4) + 's';
    if (Math.random() > 0.6) p.style.background = 'var(--racing-red)';
    container.appendChild(p);
  }
}

// ===== 3D Tilt Effect =====
function initTilt() {
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const rx = (y - cy) / cy * -8;
      const ry = (x - cx) / cx * 8;
      card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(800px) rotateX(0) rotateY(0)';
    });
  });
}

// ===== Typing Effect =====
function initTyping(elements) {
  elements.forEach(el => {
    const text = el.dataset.text || el.textContent;
    el.textContent = '';
    el.classList.add('typing');
    let i = 0;
    const interval = setInterval(() => {
      el.textContent = text.slice(0, i + 1);
      i++;
      if (i >= text.length) {
        clearInterval(interval);
        setTimeout(() => el.classList.remove('typing'), 500);
      }
    }, 50);
  });
}

// ===== Parallax =====
function initParallax() {
  window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    document.querySelectorAll('[data-parallax]').forEach(el => {
      const speed = parseFloat(el.dataset.parallax) || 0.5;
      el.style.transform = `translateY(${scrolled * speed}px)`;
    });
  }, { passive: true });
}

// ===== Image Lazy Load =====
function initLazyLoad() {
  const images = document.querySelectorAll('img[loading="lazy"]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          observer.unobserve(img);
        }
      });
    });
    images.forEach(img => observer.observe(img));
  }
}

// ===== Smooth Scroll to Anchor =====
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ===== Number Counter =====
function animateCounter(el, target, duration = 2000) {
  const start = performance.now();
  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target).toLocaleString();
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ===== Garage To Track Timeline =====
function initTimeline() {
  const steps = document.querySelectorAll('.gt-step');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        entry.target.style.animation = `fade-in-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards`;
        entry.target.style.animationDelay = (i * 0.15) + 's';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });
  steps.forEach(s => observer.observe(s));
}

// ===== Hero Background Zoom =====
function initHeroZoom() {
  const heroBg = document.getElementById('heroBg');
  if (!heroBg) return;
  let scale = 1;
  window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    if (scrolled < window.innerHeight) {
      scale = 1 + scrolled * 0.0003;
      heroBg.style.transform = `scale(${scale})`;
      heroBg.style.opacity = 1 - scrolled / window.innerHeight * 0.5;
    }
  }, { passive: true });
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  createParticles(document.querySelector('.particles'));
  initTilt();
  initParallax();
  initLazyLoad();
  initSmoothScroll();
  initTimeline();
  initHeroZoom();
});