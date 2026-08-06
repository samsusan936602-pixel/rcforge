/**
 * RCForge SEO Helper
 * Injects structured data, Open Graph tags, and analytics.
 * Deployment URLs are emitted only after an owned site URL is configured.
 */

// ===== Google Analytics (explicit opt-in only) =====
function initAnalytics() {
  const gaId = globalThis.RCForgeConfig?.analyticsId || '';
  const consent = localStorage.getItem('rcforge_cookie_consent');
  if (consent !== 'accepted' || !gaId) return;
  if (document.querySelector('script[data-rcforge-analytics]')) return;

  const script = document.createElement('script');
  script.async = true;
  script.dataset.rcforgeAnalytics = 'true';
  script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', gaId, { anonymize_ip: true });
}

// ===== GPC (Global Privacy Control) Detection =====
function checkGPC() {
  if (navigator.globalPrivacyControl) {
    // User has enabled GPC — opt them out automatically
    localStorage.setItem('rcforge_cookie_consent', 'declined');
    console.log('GPC signal detected — user opted out of data sharing.');
  }
}

// ===== Inject Open Graph + Twitter Card meta tags =====
function injectMetaTags() {
  const config = globalThis.RCForgeConfig || {};
  const siteURL = (globalThis.RCForgeConfig?.siteURL || '').replace(/\/+$/, '');
  const title = document.title.split(' | ')[0];
  const desc = document.querySelector('meta[name="description"]')?.content || 'RCForge — Tools, Gear & Accessories For RC Enthusiasts';
  const tags = [
    { property: 'og:title', content: title },
    { property: 'og:description', content: desc },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'RCForge' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: desc }
  ];

  if (siteURL) {
    const url = new URL(window.location.pathname, siteURL).href;
    const image = new URL(
      config.shareImage || '/assets/images/products/rcf_rcf_001.jpg',
      siteURL
    ).href;

    tags.push(
      { property: 'og:url', content: url },
      { property: 'og:image', content: image },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:image', content: image }
    );

    if (!document.querySelector('link[rel="canonical"]')) {
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = url;
      document.head.appendChild(link);
    }
  }

  tags.forEach(tag => {
    const key = tag.property ? 'property' : 'name';
    const val = tag.property || tag.name;
    if (!document.querySelector(`meta[${key}="${val}"]`)) {
      const meta = document.createElement('meta');
      meta.setAttribute(key, val);
      meta.setAttribute('content', tag.content);
      document.head.appendChild(meta);
    }
  });
}

// ===== Inject JSON-LD for products =====
function injectProductSchema(product) {
  const config = globalThis.RCForgeConfig || {};
  const siteURL = (config.siteURL || '').replace(/\/+$/, '');
  if (!product || !siteURL) return;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    'name': product.name,
    'description': product.description,
    'sku': product.sku,
    'brand': { '@type': 'Brand', 'name': 'RCForge' },
    'category': product.category,
    'image': (product.images || []).map(img => new URL(img, siteURL).href),
    'offers': {
      '@type': 'Offer',
      'price': product.price.toFixed(2),
      'priceCurrency': 'USD',
      'availability': product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      'url': new URL('/product.html?id=' + product.id, siteURL).href,
      'seller': {
        '@type': 'Organization',
        'name': config.legalName || config.brandName || 'RCForge'
      }
    }
  };

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

// ===== Inject Organization schema on all pages =====
function injectOrganizationSchema() {
  const config = globalThis.RCForgeConfig || {};
  const siteURL = (config.siteURL || '').replace(/\/+$/, '');
  if (!siteURL) return;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    'name': config.legalName || config.brandName || 'RCForge',
    'alternateName': config.brandName || 'RCForge',
    'url': siteURL,
    'description': 'Tools, Gear & Accessories For RC Enthusiasts'
  };

  if (config.businessAddress) {
    schema.address = {
      '@type': 'PostalAddress',
      'streetAddress': config.businessAddress.street,
      'addressLocality': config.businessAddress.city,
      'addressRegion': config.businessAddress.state,
      'postalCode': config.businessAddress.postalCode,
      'addressCountry': config.businessAddress.country
    };
  }

  if (config.telephone || config.supportEmail) {
    schema.contactPoint = {
      '@type': 'ContactPoint',
      'contactType': 'customer service',
      'availableLanguage': 'English'
    };
    if (config.telephone) schema.contactPoint.telephone = config.telephone;
    if (config.supportEmail) schema.contactPoint.email = config.supportEmail;
  }

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

// ===== Init on all pages =====
document.addEventListener('DOMContentLoaded', () => {
  checkGPC();
  injectMetaTags();
  injectOrganizationSchema();
  initAnalytics();
});
