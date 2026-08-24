# RCForge Static Store Safety Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make RCForge a safe, internally consistent static demo without storing payment credentials or claiming unavailable production services.

**Architecture:** Add a pure commerce module for quote/order calculations, keep local API behavior behind `useLocalData`, and move article records to JSON. Apply semantic/accessibility and responsive fixes without changing the visual design or adding a framework/build step.

**Tech Stack:** HTML5, CSS3, browser JavaScript, Node.js built-in test runner, localStorage, Python static HTTP server.

---

## File map

- Create `assets/js/commerce.js`: pure pricing, customer allow-list, and order-item helpers.
- Create `assets/js/site-config.js`: deployment-dependent identity and demo-mode values.
- Create `data/articles.json`: six article records.
- Create `tests/regression.test.js`: Node regression suite.
- Modify `assets/js/api.js`: safe local checkout and guarded local handlers.
- Modify `assets/js/cart.js`: dynamic quote, demo checkout, thank-you redirect.
- Modify `assets/js/app.js`: consent, demo forms, semantic UI helpers.
- Modify `assets/js/seo.js`: explicit consent and configured-origin behavior.
- Modify `article.html`, `checkout.html`, `thank-you.html`, `product.html`, `account.html`, `contact.html`, `index.html`.
- Modify all HTML pages mechanically for script order, control names, and demo/site configuration.
- Modify `assets/css/main.css`, `assets/css/responsive.css`: focus and mobile fixes.
- Modify policy pages: remove unsupported production/accessibility claims.
- Modify `robots.txt`, `sitemap.xml`: stop publishing invalid relative URLs.
- Normalize referenced product image extensions only where detected format is known.

### Task 1: Test harness and commerce calculations

**Files:**
- Create: `tests/regression.test.js`
- Create: `assets/js/commerce.js`

- [ ] **Step 1: Write failing commerce tests**

Add tests using `node:test`:

```js
test('shipping is 6.99 below $50 and free at $50', () => {
  assert.equal(commerce.getShippingCost(49.99), 6.99);
  assert.equal(commerce.getShippingCost(50), 0);
});

test('quote applies selected state estimate and rounds money', () => {
  const quote = commerce.calculateQuote([{ price: 19.99, quantity: 2 }], 'CA');
  assert.deepEqual(quote, {
    subtotal: 39.98,
    shipping: 6.99,
    taxRate: 0.0725,
    tax: 2.9,
    total: 49.87
  });
});

test('customer allow-list excludes payment credentials', () => {
  const safe = commerce.sanitizeCustomerData({
    email: 'a@example.com',
    state: 'CO',
    cardNumber: '4111111111111111',
    cardCvv: '123'
  });
  assert.deepEqual(safe, { email: 'a@example.com', state: 'CO' });
  assert.equal(JSON.stringify(safe).includes('4111'), false);
  assert.equal(JSON.stringify(safe).includes('123'), false);
});
```

- [ ] **Step 2: Run tests and verify RED**

Run:

```powershell
node --test tests/regression.test.js
```

Expected: FAIL because `assets/js/commerce.js` does not exist.

- [ ] **Step 3: Implement pure commerce module**

Expose a browser global and CommonJS export:

```js
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.RCForgeCommerce = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STATE_TAX_RATES = Object.freeze({ /* existing state rates */ });
  const money = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const getStateTaxRate = state => STATE_TAX_RATES[String(state || '').toUpperCase()] || 0;
  const getShippingCost = subtotal => Number(subtotal) >= 50 ? 0 : 6.99;
  function calculateQuote(items, state) {
    const subtotal = money(items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0));
    const shipping = getShippingCost(subtotal);
    const taxRate = getStateTaxRate(state);
    const tax = money(subtotal * taxRate);
    return { subtotal, shipping, taxRate, tax, total: money(subtotal + shipping + tax) };
  }
  function sanitizeCustomerData(data = {}) {
    const keys = ['email', 'firstName', 'lastName', 'phone', 'address', 'apt', 'city', 'state', 'zip'];
    return Object.fromEntries(keys.filter(key => data[key] !== undefined).map(key => [key, String(data[key]).trim()]));
  }
  function buildOrderItems(cart, products) {
    return cart.map(item => {
      const product = products.find(candidate => candidate.id === item.productId);
      return product ? {
        itemId: item.itemId,
        productId: item.productId,
        name: product.name,
        price: Number(product.price),
        quantity: Number(item.quantity),
        variant: item.variant || null
      } : null;
    }).filter(Boolean);
  }
  return { STATE_TAX_RATES, money, getStateTaxRate, getShippingCost, calculateQuote, sanitizeCustomerData, buildOrderItems };
});
```

- [ ] **Step 4: Run tests and verify GREEN**

Run `node --test tests/regression.test.js`.

Expected: commerce tests PASS.

### Task 2: Safe local checkout and accurate orders

**Files:**
- Test: `tests/regression.test.js`
- Modify: `assets/js/api.js`
- Modify: `assets/js/cart.js`
- Modify: `checkout.html`
- Modify: `thank-you.html`

- [ ] **Step 1: Add failing safe-order tests**

Evaluate `api.js` in a VM with localStorage and product data, then assert:

```js
assert.equal(order.items[0].price, 19.99);
assert.equal(order.subtotal, 19.99);
assert.equal(order.shippingCost, 6.99);
assert.equal(order.tax, 0.58);
assert.equal(order.total, 27.56);
assert.equal(JSON.stringify(order).includes('4111111111111111'), false);
assert.equal(JSON.stringify(order).includes('"cardCvv"'), false);
```

- [ ] **Step 2: Run safe-order test and verify RED**

Run `node --test tests/regression.test.js`.

Expected: FAIL because the current order price/totals are zero and customer data is not allow-listed.

- [ ] **Step 3: Recalculate order inside local API**

In `/checkout`:

```js
const products = await this.loadProducts();
const items = RCForgeCommerce.buildOrderItems(cart, products);
const customer = RCForgeCommerce.sanitizeCustomerData(options.body.customer || {});
const quote = RCForgeCommerce.calculateQuote(items, customer.state);
const order = {
  id: orderId,
  date: new Date().toISOString(),
  status: 'demo',
  demo: true,
  items,
  customer,
  payment: { method: String(options.body.payment?.method || 'demo') },
  subtotal: quote.subtotal,
  tax: quote.tax,
  taxRate: quote.taxRate,
  shippingCost: quote.shipping,
  total: quote.total
};
```

Never read or save `cardNumber`, `cardExpiry`, `cardCvv`, or `cardName`.

- [ ] **Step 4: Update checkout UI and quote flow**

- Remove card credential inputs.
- Add a visible demo notice.
- Change CTA to `Place Demo Order`.
- Use semantic radios named `paymentMethod`.
- Rerender quote when `[name="state"]` changes.
- Submit `{ customer, payment: { method } }`.
- Redirect to `/thank-you.html?order=${encodeURIComponent(result.orderId)}`.

- [ ] **Step 5: Lock thank-you page to saved orders**

Read only `order` from the query string. If no exact stored order exists, redirect to `/cart.html`. Never read a total from the URL.

- [ ] **Step 6: Run checkout tests and verify GREEN**

Run `node --test tests/regression.test.js`.

Expected: all checkout assertions PASS.

### Task 3: Repair six-article system

**Files:**
- Test: `tests/regression.test.js`
- Create: `data/articles.json`
- Modify: `article.html`

- [ ] **Step 1: Add failing article-data tests**

```js
test('article data contains six complete records', () => {
  const articles = JSON.parse(fs.readFileSync('data/articles.json', 'utf8'));
  assert.equal(Object.keys(articles).length, 6);
  for (const article of Object.values(articles)) {
    assert.ok(article.title);
    assert.ok(article.img);
    assert.ok(Array.isArray(article.sections));
    assert.ok(article.sections.length >= 3);
  }
});
```

- [ ] **Step 2: Verify RED**

Expected: FAIL because `data/articles.json` does not exist.

- [ ] **Step 3: Move records to valid JSON**

Create all six records, including:

```json
"rc-battery-safety": {
  "cat": "Safety",
  "title": "LiPo Battery Storage & Safety Guide",
  "author": "RCForge Team",
  "date": "March 25, 2026",
  "readTime": "9 min read",
  "img": "/assets/images/products/rcf_rcf_045.jpg",
  "sections": [
    { "h": "Storage Voltage", "p": "Always store LiPo batteries at storage voltage (3.8V per cell)." },
    { "h": "Fireproof Storage", "p": "Store batteries in fireproof bags or metal boxes in a cool, dry place." },
    { "h": "Transport Safety", "p": "Use fireproof transport bags and never pack LiPo batteries in checked luggage." }
  ]
}
```

- [ ] **Step 4: Replace inline object with fetch and DOM rendering**

Use `fetch('/data/articles.json')`, `document.createElement`, and `textContent`. On fetch failure render “Article unavailable” plus a link to `learn.html`.

- [ ] **Step 5: Verify article tests GREEN**

Run `node --test tests/regression.test.js`.

Expected: article JSON and inline-script parsing tests PASS.

### Task 4: Honest demo forms, privacy, and analytics consent

**Files:**
- Test: `tests/regression.test.js`
- Create: `assets/js/site-config.js`
- Modify: `assets/js/app.js`
- Modify: `assets/js/api.js`
- Modify: `assets/js/seo.js`
- Modify: `contact.html`
- Modify: `index.html`
- Modify: `login.html`
- Modify: `register.html`
- Modify: `policies/do-not-sell.html`

- [ ] **Step 1: Add failing policy/consent tests**

Assert that:

```js
assert.match(seoSource, /consent !== 'accepted'/);
assert.doesNotMatch(contactSource, /Message sent!/);
assert.doesNotMatch(apiSource, /Subscribed successfully/);
assert.doesNotMatch(apiSource, /Message sent successfully/);
```

- [ ] **Step 2: Verify RED**

Expected: FAIL on current optimistic success strings and consent condition.

- [ ] **Step 3: Add site configuration**

```js
window.RCForgeConfig = Object.freeze({
  demoMode: true,
  siteURL: '',
  analyticsId: '',
  supportEmail: '',
  privacyEmail: '',
  telephone: ''
});
```

- [ ] **Step 4: Make local-only handlers honest**

Return `{ success: false, demo: true, message: 'Demo only — no message was sent.' }` for contact/newsletter/password-reset/social-login stubs. UI toasts must repeat that meaning.

- [ ] **Step 5: Require explicit analytics opt-in**

Use:

```js
if (consent !== 'accepted' || !gaId) return;
```

Call `initAnalytics()` after Accept, and guard against duplicate script insertion.

- [ ] **Step 6: Verify form/consent tests GREEN**

Run `node --test tests/regression.test.js`.

### Task 5: Accessibility and semantic controls

**Files:**
- Test: `tests/regression.test.js`
- Modify: all 25 HTML files
- Modify: `assets/css/main.css`
- Modify: `assets/js/app.js`
- Modify: `product.html`
- Modify: `checkout.html`

- [ ] **Step 1: Add failing HTML accessibility tests**

Parse each HTML document and fail when:

- Search input lacks `aria-label`.
- A non-void form control is neither wrapped in a label nor linked with `for`/`id`.
- `.navbar-toggle` or `.cart-drawer-close` is a `div`/`span`.
- Apple login button lacks visible text or `aria-label`.
- Account/Bundles/Contact/Learn has no `<h1>`.

- [ ] **Step 2: Verify RED**

Run `node --test tests/regression.test.js`.

Expected: failures list current pages and controls.

- [ ] **Step 3: Apply semantic HTML**

- Search: `aria-label="Search products"`.
- Account/cart icon links: `aria-label`.
- Mobile toggle and drawer close: real `<button type="button">`.
- Labels: assign stable IDs and `for`.
- Apple buttons: visible “Apple” text.
- Payment choices: radio inputs.
- Variants, thumbnails, stars: buttons with pressed/selected state.
- Add static H1 headings to the four listed pages.

- [ ] **Step 4: Add focus and keyboard CSS**

```css
:where(a, button, input, select, textarea):focus-visible {
  outline: 3px solid var(--amber);
  outline-offset: 3px;
}
.has-dropdown:focus-within .dropdown-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}
```

- [ ] **Step 5: Verify accessibility tests GREEN**

Run `node --test tests/regression.test.js`.

### Task 6: Responsive and review consistency

**Files:**
- Test: `tests/regression.test.js`
- Modify: `assets/css/responsive.css`
- Modify: `assets/css/main.css`
- Modify: `product.html`
- Modify: `assets/js/seo.js`

- [ ] **Step 1: Add failing CSS/review tests**

Assert responsive CSS contains wishlist overrides at tablet/mobile sizes and search dropdown uses viewport-constrained width. Assert product rendering loads local reviews and user review text is assigned with `textContent`.

- [ ] **Step 2: Verify RED**

Expected: FAIL for fixed four-column wishlist and `innerHTML` review insertion.

- [ ] **Step 3: Implement responsive rules**

```css
@media (max-width: 1023px) { .wishlist-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 767px) { .wishlist-grid { grid-template-columns: 1fr; } }
.search-results { width: min(360px, calc(100vw - 24px)); }
.table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
```

- [ ] **Step 4: Render reviews safely**

Load `rcforge_reviews_<productId>`, create each review node with DOM APIs, and assign author/text/date through `textContent`. Update visible count and do not emit aggregate rating unless supporting review data is displayed.

- [ ] **Step 5: Verify responsive/review tests GREEN**

Run `node --test tests/regression.test.js`.

### Task 7: SEO, policies, and asset integrity

**Files:**
- Test: `tests/regression.test.js`
- Modify: `assets/js/seo.js`
- Modify: ten policy HTML files
- Modify: `robots.txt`
- Modify: `sitemap.xml`
- Modify: `data/products.json`
- Modify: referenced image filenames as verified

- [ ] **Step 1: Add failing SEO/asset tests**

Assert:

- Every policy page has a meta description.
- `seo.js` does not reference missing `og-default.jpg`.
- Canonical is injected only with configured `siteURL`.
- Sitemap contains no relative `<loc>`.
- Robots contains no relative Sitemap directive.
- All referenced product assets exist and their extensions match detected PNG/JPEG/WebP signatures.

- [ ] **Step 2: Verify RED**

Expected: FAIL on policy descriptions, missing OG image, relative sitemap, and 35 extension mismatches.

- [ ] **Step 3: Fix configurable metadata and sitemap**

- Use `/assets/images/products/rcf_rcf_001.jpg` as demo share fallback.
- Add concise descriptions to policy heads.
- Gate canonical/absolute OG URL injection on configured `siteURL`.
- Replace `sitemap.xml` contents with a valid empty `<urlset>` plus deployment comment.
- Remove Sitemap line from robots until deployment.

- [ ] **Step 4: Align policy language**

Remove or qualify claims for:

- Real payment processors/carriers.
- Tracking emails and guaranteed response times.
- International shipping and loyalty points.
- Saved addresses/password update/account deletion.
- Completed accessibility conformance, audits, and universal keyboard/ARIA support.
- Unverified production domain, email, telephone, and warehouse operations.

State clearly that the current site is a demonstration and no real order/payment/service request is processed.

- [ ] **Step 5: Normalize image extensions**

For each referenced `.jpg` whose detected format is WebP/PNG:

1. Rename to `.webp` or `.png`.
2. Update its exact path in `data/products.json`.
3. Verify no HTML/JS reference retains the old filename.

Do not replace or generate product content in this task.

- [ ] **Step 6: Verify SEO/asset tests GREEN**

Run `node --test tests/regression.test.js`.

### Task 8: Full regression and handoff

**Files:**
- Modify: `output/audit/RCFORGE_REGRESSION_2026-07-23.md`

- [ ] **Step 1: Parse all JavaScript**

Run:

```powershell
Get-ChildItem assets/js -Filter *.js | ForEach-Object { node --check $_.FullName }
node --test tests/regression.test.js
```

Expected: exit 0, zero failed tests.

- [ ] **Step 2: Start local server and crawl**

Run Python server on port 8023, request all HTML/CSS/JS/data/image references, and verify zero non-200 local URLs.

- [ ] **Step 3: Exercise local order flow in VM**

Add Red/Blue variants, update one item, place a CO demo order, and assert:

- Variant quantities remain independent.
- Item prices are non-zero.
- Totals equal quote.
- Cart clears after order.
- Serialized order has no card-related keys or values.

- [ ] **Step 4: Re-run audit counters**

Verify:

- 25 HTML pages.
- 25 `<main>` landmarks.
- Zero targeted unlabeled controls.
- Zero targeted clickable `div/span` core controls.
- Six valid article records.
- 98 valid product image references.
- Zero relative sitemap locations.
- Seven-day policy consistency.

- [ ] **Step 5: Update regression report**

Mark fixed, residual, and externally blocked items with the exact commands/results. Keep browser visual verification blocked unless Opera is connected.

- [ ] **Step 6: Commit implementation**

Stage only intentional project/test/report changes, inspect the staged diff, and commit with:

```powershell
git commit -m "fix: make static storefront demo safe and consistent"
```
