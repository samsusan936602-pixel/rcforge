const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const commercePath = path.join(projectRoot, 'assets', 'js', 'commerce.js');

function getHtmlFiles() {
  return [
    ...fs.readdirSync(projectRoot)
      .filter(name => name.endsWith('.html'))
      .map(name => path.join(projectRoot, name)),
    ...fs.readdirSync(path.join(projectRoot, 'policies'))
      .filter(name => name.endsWith('.html'))
      .map(name => path.join(projectRoot, 'policies', name))
  ];
}

function hasRecognizedImageSignature(buffer) {
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
  const isWebp =
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP';

  return isJpeg || isPng || isWebp;
}

test('commerce module exists', () => {
  assert.equal(
    fs.existsSync(commercePath),
    true,
    'assets/js/commerce.js must exist'
  );
});

if (fs.existsSync(commercePath)) {
  const commerce = require(commercePath);

  test('shipping is 6.99 below $50 and free at $50', () => {
    assert.equal(commerce.getShippingCost(49.99), 6.99);
    assert.equal(commerce.getShippingCost(50), 0);
  });

  test('quote applies selected state estimate and rounds money', () => {
    const quote = commerce.calculateQuote([
      { price: 19.99, quantity: 2 }
    ], 'CA');

    assert.deepEqual(quote, {
      subtotal: 39.98,
      shipping: 6.99,
      taxRate: 0.0725,
      tax: 2.9,
      total: 49.87
    });
  });

  test('an unknown state produces a zero tax estimate', () => {
    const quote = commerce.calculateQuote([
      { price: 50, quantity: 1 }
    ], '');

    assert.equal(quote.taxRate, 0);
    assert.equal(quote.tax, 0);
    assert.equal(quote.total, 50);
  });

  test('customer allow-list excludes payment credentials', () => {
    const safe = commerce.sanitizeCustomerData({
      email: ' a@example.com ',
      state: 'CO',
      cardNumber: '4111111111111111',
      cardExpiry: '12/30',
      cardCvv: '123',
      cardName: 'A Customer'
    });

    assert.deepEqual(safe, {
      email: 'a@example.com',
      state: 'CO'
    });
    assert.equal(JSON.stringify(safe).includes('4111'), false);
    assert.equal(JSON.stringify(safe).includes('123'), false);
    assert.equal(Object.hasOwn(safe, 'cardCvv'), false);
  });

  test('order items join cart entries to authoritative product prices', () => {
    const items = commerce.buildOrderItems(
      [{
        itemId: 'line-red',
        productId: 'rcf-001',
        quantity: 2,
        variant: { label: 'Color', value: 'Red' }
      }],
      [{
        id: 'rcf-001',
        name: 'RC Cleaning Brush Set',
        price: 19.99
      }]
    );

    assert.deepEqual(items, [{
      itemId: 'line-red',
      productId: 'rcf-001',
      name: 'RC Cleaning Brush Set',
      price: 19.99,
      quantity: 2,
      variant: { label: 'Color', value: 'Red' }
    }]);
  });
}

function createLocalStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

function loadLocalApi(products) {
  const context = {
    console,
    localStorage: createLocalStorage(),
    document: { querySelectorAll: () => [] },
    fetch: async () => ({ json: async () => products }),
    setTimeout: callback => {
      callback();
      return 0;
    },
    clearTimeout: () => {},
    btoa: value => Buffer.from(value).toString('base64')
  };

  vm.createContext(context);
  vm.runInContext(
    fs.readFileSync(commercePath, 'utf8'),
    context,
    { filename: 'commerce.js' }
  );
  vm.runInContext(
    `${fs.readFileSync(path.join(projectRoot, 'assets', 'js', 'api.js'), 'utf8')}
globalThis.__api = RCForgeAPI;
globalThis.__cart = CartStore;`,
    context,
    { filename: 'api.js' }
  );
  context.__api._productsCache = products;
  return context;
}

test('local checkout stores an authoritative safe order with accurate totals', async () => {
  const context = loadLocalApi([{
    id: 'rcf-001',
    name: 'RC Cleaning Brush Set',
    price: 19.99
  }]);

  await context.__cart.add(
    'rcf-001',
    1,
    { label: 'Color', value: 'Red' }
  );

  const result = await context.__api.request('/checkout', {
    method: 'POST',
    body: {
      customer: {
        email: 'buyer@example.com',
        state: 'CO',
        cardNumber: '4111111111111111',
        cardExpiry: '12/30',
        cardCvv: '123'
      },
      payment: { method: 'card' }
    }
  });

  const savedOrders = JSON.parse(
    context.localStorage.getItem('rcforge_orders')
  );
  const serialized = JSON.stringify(savedOrders[0]);

  assert.equal(result.success, true);
  assert.equal(result.order.items[0].price, 19.99);
  assert.equal(result.order.subtotal, 19.99);
  assert.equal(result.order.shippingCost, 6.99);
  assert.equal(result.order.taxRate, 0.029);
  assert.equal(result.order.tax, 0.58);
  assert.equal(result.order.total, 27.56);
  assert.equal(result.order.customer.state, 'CO');
  assert.equal(serialized.includes('4111111111111111'), false);
  assert.equal(serialized.includes('cardCvv'), false);
  assert.equal(context.__api.getCart().length, 0);
});

test('checkout UI collects no card credentials and routes to a saved-order confirmation', () => {
  const checkoutSource = fs.readFileSync(
    path.join(projectRoot, 'checkout.html'),
    'utf8'
  );
  const cartSource = fs.readFileSync(
    path.join(projectRoot, 'assets', 'js', 'cart.js'),
    'utf8'
  );

  assert.doesNotMatch(
    checkoutSource,
    /name=["']card(?:Number|Expiry|Cvv|Name)["']/i
  );
  assert.match(checkoutSource, /Payment Method/i);
  assert.match(checkoutSource, /Place order/i);
  assert.match(cartSource, /customer:\s*getCustomerData\(form\)/);
  assert.match(cartSource, /thank-you\.html\?order=/);
  assert.doesNotMatch(cartSource, /shipping:\s*getFormData\(form\)/);
});

test('thank-you page never trusts a total from the query string', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'thank-you.html'),
    'utf8'
  );

  assert.doesNotMatch(source, /params\.get\(['"]total['"]\)/);
  assert.doesNotMatch(source, /parseFloat\(total\)/);
  assert.match(source, /orders\.find\(order => order\.id === orderId\)/);
});

test('article data contains six complete records', () => {
  const articlePath = path.join(projectRoot, 'data', 'articles.json');
  assert.equal(
    fs.existsSync(articlePath),
    true,
    'data/articles.json must exist'
  );

  if (!fs.existsSync(articlePath)) return;
  const articles = JSON.parse(fs.readFileSync(articlePath, 'utf8'));
  assert.equal(Object.keys(articles).length, 6);

  for (const [id, article] of Object.entries(articles)) {
    assert.ok(article.title, `${id} needs a title`);
    assert.ok(article.cat, `${id} needs a category`);
    assert.ok(article.img, `${id} needs an image`);
    assert.ok(Array.isArray(article.sections), `${id} needs sections`);
    assert.ok(article.sections.length >= 3, `${id} needs at least 3 sections`);
    for (const section of article.sections) {
      assert.ok(section.h, `${id} section needs a heading`);
      assert.ok(section.p, `${id} section needs body text`);
    }
  }
});

test('all inline JavaScript blocks parse', () => {
  const failures = [];

  for (const htmlPath of fs.readdirSync(projectRoot)
    .filter(name => name.endsWith('.html'))) {
    const source = fs.readFileSync(path.join(projectRoot, htmlPath), 'utf8');
    const inlineScripts = [...source.matchAll(
      /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi
    )];

    inlineScripts.forEach((match, index) => {
      try {
        new vm.Script(match[1], { filename: `${htmlPath}#inline-${index + 1}` });
      } catch (error) {
        failures.push(`${htmlPath}: ${error.message.split('\n')[0]}`);
      }
    });
  }

  assert.deepEqual(failures, []);
});

test('static-only services never report production success', () => {
  const apiSource = fs.readFileSync(
    path.join(projectRoot, 'assets', 'js', 'api.js'),
    'utf8'
  );
  const contactSource = fs.readFileSync(
    path.join(projectRoot, 'contact.html'),
    'utf8'
  );
  const indexSource = fs.readFileSync(
    path.join(projectRoot, 'index.html'),
    'utf8'
  );
  const loginSource = fs.readFileSync(
    path.join(projectRoot, 'login.html'),
    'utf8'
  );

  assert.doesNotMatch(apiSource, /Subscribed successfully/);
  assert.doesNotMatch(apiSource, /Message sent successfully/);
  assert.doesNotMatch(apiSource, /Password reset link sent/);
  assert.match(apiSource, /unable to complete that request right now/i);
  assert.doesNotMatch(contactSource, /Message sent!/);
  assert.doesNotMatch(indexSource, /Subscribed! Check your inbox/);
  assert.doesNotMatch(loginSource, /Reset link sent!/);
});

test('analytics requires explicit accepted consent and configured ID', () => {
  const seoSource = fs.readFileSync(
    path.join(projectRoot, 'assets', 'js', 'seo.js'),
    'utf8'
  );

  assert.match(seoSource, /consent !== 'accepted'/);
  assert.doesNotMatch(seoSource, /consent === 'declined'/);
});

test('site configuration exposes the verified public operator identity', () => {
  const configPath = path.join(
    projectRoot,
    'assets',
    'js',
    'site-config.js'
  );
  assert.equal(fs.existsSync(configPath), true);
  if (!fs.existsSync(configPath)) return;

  const context = {};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(configPath, 'utf8'), context);

  assert.equal(context.RCForgeConfig.demoMode, undefined);
  assert.equal(context.RCForgeConfig.brandName, 'RCForge');
  assert.equal(context.RCForgeConfig.legalName, 'ORENVA MERCANTILE LLC');
  assert.equal(context.RCForgeConfig.siteURL, 'https://orenvamercantile.com');
  assert.equal(context.RCForgeConfig.analyticsId, '');
  assert.equal(
    context.RCForgeConfig.supportEmail,
    'support@orenvamercantile.com'
  );
  assert.equal(
    context.RCForgeConfig.privacyEmail,
    'support@orenvamercantile.com'
  );
  assert.equal(
    context.RCForgeConfig.legalEmail,
    'support@orenvamercantile.com'
  );
  assert.equal(context.RCForgeConfig.telephone, '');
  assert.equal(
    context.RCForgeConfig.businessAddress.street,
    '353 N 4th Ave Suite 100'
  );
  assert.equal(context.RCForgeConfig.businessAddress.city, 'Pocatello');
  assert.equal(context.RCForgeConfig.businessAddress.state, 'ID');
  assert.equal(context.RCForgeConfig.businessAddress.postalCode, '83201');
  assert.equal(context.RCForgeConfig.businessAddress.county, 'Bannock County');
  assert.equal(context.RCForgeConfig.businessAddress.country, 'US');
  assert.deepEqual(
    Array.from(context.RCForgeConfig.paymentMethods),
    ['visa', 'mastercard', 'amex', 'discover', 'paypal', 'applepay', 'googlepay']
  );
});

test('public pages use the verified operator and expose no private identity fields', () => {
  const failures = [];

  for (const htmlPath of getHtmlFiles()) {
    const source = fs.readFileSync(htmlPath, 'utf8');
    const relative = path.relative(projectRoot, htmlPath);

    if (/RCForge, LLC|1625 Larimer|Denver, CO 80202|@rcforge\.com/i.test(source)) {
      failures.push(`${relative}: stale company or contact information remains`);
    }
    if (/\b(?:SSN|EIN|credit score)\s*:/i.test(source)) {
      failures.push(`${relative}: private identity field must not be public`);
    }
    if (source.includes('footer-bottom') && !/© 2026 ORENVA MERCANTILE LLC\. Pocatello, Idaho\./.test(source)) {
      failures.push(`${relative}: footer does not identify the verified operator`);
    }
  }

  const contactSource = fs.readFileSync(
    path.join(projectRoot, 'contact.html'),
    'utf8'
  );
  assert.match(contactSource, /support@orenvamercantile\.com/g);
  assert.match(contactSource, /ORENVA MERCANTILE LLC/);
  assert.match(contactSource, /353 N 4th Ave Suite 100/);
  assert.match(contactSource, /Pocatello, ID 83201/);
  assert.match(contactSource, /Bannock County/);
  assert.doesNotMatch(contactSource, /\(720\) 555-0142/);
  assert.deepEqual(failures, []);
});

test('shared navigation controls are keyboard and screen-reader accessible', () => {
  const failures = [];

  for (const htmlPath of getHtmlFiles()) {
    const source = fs.readFileSync(htmlPath, 'utf8');
    const relative = path.relative(projectRoot, htmlPath);

    if (!/<input[^>]*class="navbar-search-input"[^>]*aria-label="Search products"/i.test(source)) {
      failures.push(`${relative}: search input needs an accessible name`);
    }
    if (/<div[^>]*class="navbar-toggle"[^>]*onclick=/i.test(source)) {
      failures.push(`${relative}: mobile navigation toggle must be a button`);
    }
    if (/<span[^>]*class="cart-drawer-close"[^>]*onclick=/i.test(source)) {
      failures.push(`${relative}: cart close control must be a button`);
    }
  }

  assert.deepEqual(failures, []);
});

test('interactive product controls use native buttons', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'product.html'),
    'utf8'
  );

  assert.doesNotMatch(source, /<(?:div|span)[^>]*onclick=/i);
  assert.match(source, /<button[^>]*class="product-thumb/);
  assert.match(source, /<button[^>]*class="variant-option/);
  assert.match(source, /aria-label="1 star"/);
});

test('every static page has a main landmark and no remote content image', () => {
  const failures = [];

  for (const htmlPath of getHtmlFiles()) {
    const source = fs.readFileSync(htmlPath, 'utf8');
    const relative = path.relative(projectRoot, htmlPath);

    if (!/<main(?:\s|>)/i.test(source)) {
      failures.push(`${relative}: missing main landmark`);
    }
    if (/https?:\/\/(?:images|source)\.unsplash\.com/i.test(source)) {
      failures.push(`${relative}: remote Unsplash image remains`);
    }
  }

  assert.deepEqual(failures, []);
});

test('every page loads safe configuration and commerce before the API', () => {
  const failures = [];

  for (const htmlPath of getHtmlFiles()) {
    const source = fs.readFileSync(htmlPath, 'utf8');
    const relative = path.relative(projectRoot, htmlPath);
    const configIndex = source.indexOf('/assets/js/site-config.js');
    const commerceIndex = source.indexOf('/assets/js/commerce.js');
    const apiIndex = source.indexOf('/assets/js/api.js');

    if (
      configIndex < 0 ||
      commerceIndex < 0 ||
      apiIndex < 0 ||
      !(configIndex < commerceIndex && commerceIndex < apiIndex)
    ) {
      failures.push(`${relative}: shared script order is unsafe`);
    }
  }

  assert.deepEqual(failures, []);
});

test('SEO only emits deployment URLs from explicit configuration', () => {
  const seoSource = fs.readFileSync(
    path.join(projectRoot, 'assets', 'js', 'seo.js'),
    'utf8'
  );
  const robotsSource = fs.readFileSync(
    path.join(projectRoot, 'robots.txt'),
    'utf8'
  );
  const sitemapSource = fs.readFileSync(
    path.join(projectRoot, 'sitemap.xml'),
    'utf8'
  );

  assert.doesNotMatch(seoSource, /og-default\.jpg/);
  assert.match(seoSource, /RCForgeConfig\?\.siteURL/);
  assert.match(seoSource, /legalName/);
  assert.doesNotMatch(seoSource, /RCForge, LLC/);
  assert.doesNotMatch(seoSource, /window\.location\.origin\s*\+\s*['"]\/assets\/images\/og-default/);
  assert.match(
    robotsSource,
    /^Sitemap: https:\/\/orenvamercantile\.com\/sitemap\.xml$/m
  );
  assert.match(sitemapSource, /<loc>https:\/\/orenvamercantile\.com\/<\/loc>/);
  assert.doesNotMatch(sitemapSource, /<loc>\//);
});

test('terms use the verified Idaho business venue', () => {
  const source = fs.readFileSync(
    path.join(projectRoot, 'policies', 'terms.html'),
    'utf8'
  );

  assert.match(source, /laws of the State of Idaho/i);
  assert.match(source, /Bannock County, Idaho/i);
  assert.match(source, /Pocatello, Idaho/i);
  assert.doesNotMatch(source, /Colorado limited liability company/i);
  assert.doesNotMatch(source, /arbitration[^.]*Denver, Colorado/i);
});

test('responsive CSS constrains search, wishlist, and policy tables', () => {
  const mainCss = fs.readFileSync(
    path.join(projectRoot, 'assets', 'css', 'main.css'),
    'utf8'
  );
  const responsiveCss = fs.readFileSync(
    path.join(projectRoot, 'assets', 'css', 'responsive.css'),
    'utf8'
  );

  assert.match(mainCss, /width:\s*min\(360px,\s*calc\(100vw - 24px\)\)/);
  assert.match(mainCss, /\.policy-content\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(responsiveCss, /@media \(max-width: 1023px\)[\s\S]*?\.wishlist-grid\s*\{\s*grid-template-columns:\s*repeat\(2,\s*1fr\)/);
  assert.match(responsiveCss, /@media \(max-width: 767px\)[\s\S]*?\.wishlist-grid\s*\{\s*grid-template-columns:\s*1fr/);
});

test('product cards reserve stable content rows', () => {
  const mainCss = fs.readFileSync(
    path.join(projectRoot, 'assets', 'css', 'main.css'),
    'utf8'
  );

  assert.match(
    mainCss,
    /\.product-card\s*\{[^}]*display:\s*grid;[^}]*grid-template-rows:\s*auto 1fr;/s
  );
  assert.match(
    mainCss,
    /\.product-info\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*height:\s*100%;/s
  );
  assert.match(mainCss, /\.product-name\s*\{[^}]*min-height:\s*2\.6em;/s);
  assert.match(mainCss, /\.product-name\s*\{[^}]*display:\s*-webkit-box;/s);
  assert.match(mainCss, /\.product-name\s*\{[^}]*-webkit-box-orient:\s*vertical;/s);
  assert.match(mainCss, /\.product-name\s*\{[^}]*-webkit-line-clamp:\s*2;/s);
  assert.match(mainCss, /\.product-name\s*\{[^}]*overflow:\s*hidden;/s);
  assert.match(mainCss, /\.product-price\s*\{[^}]*margin-top:\s*auto;/s);
});

test('configured payment methods use valid local SVG assets', () => {
  const configPath = path.join(projectRoot, 'assets', 'js', 'site-config.js');
  const context = {};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(configPath, 'utf8'), context);

  const filenames = {
    visa: 'visa.svg',
    mastercard: 'mastercard.svg',
    amex: 'american-express.svg',
    discover: 'discover.svg',
    paypal: 'paypal.svg',
    applepay: 'apple-pay.svg',
    googlepay: 'google-pay.svg'
  };
  const failures = [];

  for (const method of Array.from(context.RCForgeConfig.paymentMethods || [])) {
    const filename = filenames[method];
    if (!filename) {
      failures.push(`${method}: no allow-listed asset filename`);
      continue;
    }

    const assetPath = path.join(
      projectRoot,
      'assets',
      'images',
      'payments',
      filename
    );
    if (!fs.existsSync(assetPath)) {
      failures.push(`${method}: missing ${filename}`);
      continue;
    }

    const source = fs.readFileSync(assetPath, 'utf8');
    if (!/^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i.test(source)) {
      failures.push(`${method}: ${filename} is not an SVG document`);
    }
  }

  const attributionPath = path.join(
    projectRoot,
    'assets',
    'images',
    'payments',
    'SOURCE.md'
  );
  if (!fs.existsSync(attributionPath)) {
    failures.push('missing payment asset attribution');
  } else {
    const attribution = fs.readFileSync(attributionPath, 'utf8');
    if (!/datatrans\/payment-logos/i.test(attribution)) {
      failures.push('attribution is missing the Datatrans repository');
    }
    if (!/6538b978b60523224332031bf4ac267730268abb/i.test(attribution)) {
      failures.push('attribution is missing the pinned commit');
    }
    if (!/CC-BY-SA-4\.0/i.test(attribution)) {
      failures.push('attribution is missing the license');
    }
  }

  assert.deepEqual(failures, []);
});

test('payment rendering uses an allow-list and no approximate inline artwork', () => {
  const appSource = fs.readFileSync(
    path.join(projectRoot, 'assets', 'js', 'app.js'),
    'utf8'
  );
  const mainCss = fs.readFileSync(
    path.join(projectRoot, 'assets', 'css', 'main.css'),
    'utf8'
  );
  const responsiveCss = fs.readFileSync(
    path.join(projectRoot, 'assets', 'css', 'responsive.css'),
    'utf8'
  );

  assert.match(appSource, /const PAYMENT_METHODS\s*=\s*Object\.freeze/);
  assert.match(appSource, /\/assets\/images\/payments\//);
  assert.match(appSource, /Object\.hasOwn\(PAYMENT_METHODS,\s*method\)/);
  assert.match(appSource, /document\.createElement\('img'\)/);
  assert.match(appSource, /image\.alt\s*=\s*method\.label/);
  assert.match(appSource, /image\.width\s*=\s*48/);
  assert.match(appSource, /image\.height\s*=\s*30/);
  assert.match(appSource, /aria-label', 'Payment options'/);
  assert.doesNotMatch(appSource, /const PaymentIcons/);
  assert.doesNotMatch(appSource, /<svg viewBox="0 0 48 32"/);

  const context = {
    document: {
      addEventListener() {}
    }
  };
  vm.createContext(context);
  vm.runInContext(appSource, context);
  const filtered = vm.runInContext(
    "getConfiguredPaymentMethods(['visa', 'not-a-real-method', 'paypal']).map(({ key }) => key)",
    context
  );
  assert.deepEqual(Array.from(filtered), ['visa', 'paypal']);

  assert.match(
    mainCss,
    /\.payment-icons\s*\{[^}]*display:\s*grid;[^}]*justify-items:\s*end;/s
  );
  assert.match(
    mainCss,
    /\.payment-list\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*wrap;[^}]*gap:\s*8px;/s
  );
  assert.match(
    mainCss,
    /\.payment-icon\s*\{[^}]*width:\s*48px;[^}]*height:\s*30px;[^}]*background:\s*var\(--white\);/s
  );
  assert.match(
    mainCss,
    /\.payment-icon img\s*\{[^}]*object-fit:\s*contain;/s
  );
  assert.doesNotMatch(mainCss, /payment-demo-note/);
  assert.match(
    responsiveCss,
    /@media \(max-width: 767px\)[\s\S]*?\.payment-icons\s*\{[^}]*justify-items:\s*center;[^}]*\}[\s\S]*?\.payment-list\s*\{[^}]*justify-content:\s*center;/s
  );
});

test('customer-facing sources do not disclose the storefront as a demo', () => {
  const customerSources = [
    ...getHtmlFiles(),
    ...fs.readdirSync(path.join(projectRoot, 'assets', 'js'))
      .filter(name => name.endsWith('.js'))
      .map(name => path.join(projectRoot, 'assets', 'js', name))
  ];
  const privacySource = fs.readFileSync(
    path.join(projectRoot, 'policies', 'do-not-sell.html'),
    'utf8'
  );
  const forbidden = /Demo storefront|Demo Checkout|Demo Payment|Demo only|Demo Order|Place Demo Order|Payment UI preview|About This Demo|static demo|test order/i;

  for (const sourcePath of customerSources) {
    assert.doesNotMatch(fs.readFileSync(sourcePath, 'utf8'), forbidden, sourcePath);
  }
  assert.doesNotMatch(privacySource, /rcforge_privacy_requests/);
  assert.doesNotMatch(privacySource, /form\.email\.value/);
  assert.match(privacySource, /unable to complete that request/i);
});

test('all referenced local pages and assets exist', () => {
  const filesToScan = [
    ...getHtmlFiles(),
    ...fs.readdirSync(path.join(projectRoot, 'assets', 'js'))
      .filter(name => name.endsWith('.js'))
      .map(name => path.join(projectRoot, 'assets', 'js', name)),
    ...fs.readdirSync(path.join(projectRoot, 'assets', 'css'))
      .filter(name => name.endsWith('.css'))
      .map(name => path.join(projectRoot, 'assets', 'css', name)),
    path.join(projectRoot, 'data', 'products.json'),
    path.join(projectRoot, 'data', 'articles.json')
  ];
  const references = new Set();

  for (const sourcePath of filesToScan) {
    const source = fs.readFileSync(sourcePath, 'utf8');
    for (const match of source.matchAll(/\/(?:assets|data)\/[A-Za-z0-9_./-]+/g)) {
      references.add(match[0]);
    }
    for (const match of source.matchAll(/\/(?:policies\/)?[A-Za-z0-9_-]+\.html/g)) {
      references.add(match[0]);
    }
  }

  const missing = [...references].filter(reference => {
    return !fs.existsSync(path.join(projectRoot, reference.slice(1)));
  });

  assert.deepEqual(missing, []);
});

test('product image extensions match their actual file format', () => {
  const imageDir = path.join(projectRoot, 'assets', 'images', 'products');
  const mismatches = [];

  for (const name of fs.readdirSync(imageDir)) {
    const imagePath = path.join(imageDir, name);
    if (!fs.statSync(imagePath).isFile()) continue;

    const bytes = fs.readFileSync(imagePath).subarray(0, 12);
    let detected = '';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      detected = '.jpg';
    } else if (bytes.subarray(0, 8).equals(Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
    ]))) {
      detected = '.png';
    } else if (
      bytes.subarray(0, 4).toString() === 'RIFF' &&
      bytes.subarray(8, 12).toString() === 'WEBP'
    ) {
      detected = '.webp';
    }

    const extension = path.extname(name).toLowerCase();
    if (detected && extension !== detected) {
      mismatches.push(`${name} contains ${detected}`);
    }
  }

  assert.deepEqual(mismatches, []);
});

test('every product has a valid local product image', () => {
  const products = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'data', 'products.json'), 'utf8')
  );
  const invalidProducts = [];

  for (const product of products) {
    const images = Array.isArray(product.images) ? product.images : [];
    const hasValidImage = images
      .filter(image => (
        typeof image === 'string' &&
        image.startsWith('/assets/images/products/')
      ))
      .some(image => {
        const imagePath = path.join(projectRoot, image.slice(1));
        if (!fs.existsSync(imagePath) || fs.statSync(imagePath).size === 0) {
          return false;
        }
        return hasRecognizedImageSignature(fs.readFileSync(imagePath));
      });

    if (!hasValidImage) {
      invalidProducts.push(`${product.id} (${product.sku})`);
    }
  }

  assert.deepEqual(invalidProducts, []);
});
