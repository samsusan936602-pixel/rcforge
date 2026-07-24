# RCForge Product Card And Payment Badge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep all 98 currently valid products, make product-card content align predictably at every breakpoint, and replace the approximate inline payment artwork with accessible, locally hosted, configuration-driven brand assets.

**Architecture:** Add regression gates before changing presentation code. Product alignment remains CSS-only. Payment methods are declared in `site-config.js`, filtered through a fixed allow-list in `app.js`, rendered as semantic local images, and disclosed as a demo preview. The seven enabled payment assets come from a pinned Datatrans `payment-logos` revision; Shop Pay remains disabled because Shopify restricts its assets to merchants that have activated Shop Pay.

**Tech Stack:** Pure HTML/CSS/JS, Node built-in test runner, local SVG assets

---

## Baseline and constraints

- The approved design is in `docs/superpowers/specs/2026-07-24-product-card-payment-badges-design.md`.
- A fresh read-only audit found 98 products, 0 empty image lists, 0 missing image files, and 0 unrecognizable image files. Therefore, no `data/products.json` edit is expected.
- Do not generate product images or substitute generic placeholders.
- Do not add a framework, package manager, build step, or backend.
- Preserve the current product-card hover, wishlist, Quick Add, filtering, and responsive column behavior.
- Keep the storefront in explicit demo mode; no payment mark may imply that a live payment processor is connected.
- Use these pinned Datatrans sources at commit `6538b978b60523224332031bf4ac267730268abb`:
  - `assets/cards/visa.svg`
  - `assets/cards/mastercard.svg`
  - `assets/cards/american-express.svg`
  - `assets/cards/discover.svg`
  - `assets/apm/paypal.svg`
  - `assets/wallets/apple-pay.svg`
  - `assets/wallets/google-pay.svg`
- Record Datatrans attribution and its CC-BY-SA-4.0 license in `assets/images/payments/SOURCE.md`.
- Do not add Shop Pay to `paymentMethods`. Shopify's published trademark rules limit the asset to Shopify merchants that have activated Shop Pay.

## Task 1: Lock product image integrity into regression tests

**Files:**

- Modify: `tests/regression.test.js`
- Inspect only: `data/products.json`
- Inspect only: `assets/images/products/`

- [ ] Add a reusable image-signature helper near the existing test helpers:

```javascript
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
```

- [ ] Add a regression test named `every product has a valid local product image` that:
  - parses `data/products.json`;
  - requires `images` to be a non-empty array;
  - considers only paths beginning with `/assets/images/products/`;
  - resolves each path under `projectRoot`;
  - requires at least one candidate that exists, is non-empty, and passes `hasRecognizedImageSignature`;
  - accumulates product IDs and SKUs in one failure array so a future failure identifies every affected record.

- [ ] Run the focused test:

```powershell
node --test --test-name-pattern "every product has a valid local product image" tests/regression.test.js
```

Expected: PASS. This is a characterization gate for the already-valid catalog.

- [ ] Confirm the count and failure list with a read-only Node command:

```powershell
node -e "const fs=require('fs');const path=require('path');const p=JSON.parse(fs.readFileSync('data/products.json','utf8'));const bad=p.filter(x=>!Array.isArray(x.images)||!x.images.some(i=>i.startsWith('/assets/images/products/')&&fs.existsSync(path.join(process.cwd(),i.slice(1)))&&fs.statSync(path.join(process.cwd(),i.slice(1))).size>0));console.log({products:p.length,bad:bad.map(x=>x.sku)})"
```

Expected:

```text
{ products: 98, bad: [] }
```

- [ ] Do not edit `data/products.json` when the expected result is obtained. If the test unexpectedly finds a bad record, stop this task, report the exact ID/SKU, and reconcile the result with the approved design before deleting data.

- [ ] Commit:

```powershell
git add tests/regression.test.js
git commit -m "test: enforce catalog image integrity"
```

## Task 2: Add a failing regression test for product-card alignment

**Files:**

- Modify: `tests/regression.test.js`
- Test target: `assets/css/main.css`

- [ ] Add a test named `product cards reserve stable content rows` that reads `assets/css/main.css` and asserts:
  - `.product-card` contains `display: grid` and `grid-template-rows: auto 1fr`;
  - `.product-info` contains `display: flex`, `flex-direction: column`, and `height: 100%`;
  - `.product-name` contains `display: -webkit-box`, `-webkit-box-orient: vertical`, `-webkit-line-clamp: 2`, `overflow: hidden`, and `min-height: 2.6em`;
  - `.product-price` contains `margin-top: auto`.

- [ ] Run the focused test:

```powershell
node --test --test-name-pattern "product cards reserve stable content rows" tests/regression.test.js
```

Expected: FAIL because the current CSS has none of the required layout constraints.

## Task 3: Implement CSS-only product-card alignment

**Files:**

- Modify: `assets/css/main.css:644`
- Verify: `assets/css/responsive.css:170`
- Test: `tests/regression.test.js`

- [ ] Update the existing product-card rules without introducing a second override block:

```css
.product-card {
  display: grid;
  grid-template-rows: auto 1fr;
  background: var(--graphite);
  border: 1px solid var(--steel);
  border-radius: var(--r-lg);
  overflow: hidden;
  transition: all var(--t);
  position: relative;
}

.product-info {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px 18px;
}

.product-name {
  min-height: 2.6em;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--white);
  margin-bottom: 8px;
  text-transform: none;
  letter-spacing: 0;
  line-height: 1.3;
}

.product-price {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
}
```

- [ ] Leave the existing small-mobile font-size and padding overrides intact. Confirm that `2.6em` remains tied to the smaller mobile title font, so it still reserves exactly two text lines.

- [ ] Run the focused test:

```powershell
node --test --test-name-pattern "product cards reserve stable content rows" tests/regression.test.js
```

Expected: PASS.

- [ ] Run the full test suite to catch selector collisions with the product detail page:

```powershell
node --test tests/regression.test.js
```

Expected: all tests pass.

- [ ] Commit:

```powershell
git add assets/css/main.css tests/regression.test.js
git commit -m "fix: align product card content"
```

## Task 4: Add failing payment-asset and configuration tests

**Files:**

- Modify: `tests/regression.test.js`
- Test target: `assets/js/site-config.js`
- Test target: `assets/js/app.js`
- Test target: `assets/images/payments/`

- [ ] Extend `site configuration defaults to safe demo mode` to require this exact ordered list:

```javascript
assert.deepEqual(
  Array.from(context.RCForgeConfig.paymentMethods),
  ['visa', 'mastercard', 'amex', 'discover', 'paypal', 'applepay', 'googlepay']
);
```

- [ ] Add a test named `configured payment methods use valid local SVG assets` that:
  - evaluates `site-config.js` in a VM;
  - maps the seven configured keys to the expected filenames;
  - requires every file to exist under `assets/images/payments/`;
  - requires every file to be non-empty and begin with an `<svg` element after optional XML declarations or whitespace;
  - requires `assets/images/payments/SOURCE.md` to identify the Datatrans repository, pinned commit, and `CC-BY-SA-4.0`.

- [ ] Add a test named `payment rendering uses an allow-list and no approximate inline artwork` that requires `app.js` to:
  - define `PAYMENT_METHODS`;
  - reference `/assets/images/payments/`;
  - filter with `Object.hasOwn(PAYMENT_METHODS, method)`;
  - create `img` elements and set `alt`, `width`, and `height`;
  - contain `Payment UI preview — no payment is processed.`;
  - not contain `const PaymentIcons`;
  - not contain the old inline payment-card SVG prefix.

- [ ] Add a VM behavior assertion for `getConfiguredPaymentMethods` by evaluating `app.js` with a `document.addEventListener` no-op stub, then evaluating:

```javascript
getConfiguredPaymentMethods(['visa', 'not-a-real-method', 'paypal'])
  .map(({ key }) => key)
```

Expected:

```javascript
['visa', 'paypal']
```

- [ ] Run the focused tests:

```powershell
node --test --test-name-pattern "configured payment methods|payment rendering" tests/regression.test.js
```

Expected: FAIL because the configuration, assets, and allow-list renderer do not exist yet.

## Task 5: Add pinned local payment assets and source attribution

**Files:**

- Create: `assets/images/payments/visa.svg`
- Create: `assets/images/payments/mastercard.svg`
- Create: `assets/images/payments/american-express.svg`
- Create: `assets/images/payments/discover.svg`
- Create: `assets/images/payments/paypal.svg`
- Create: `assets/images/payments/apple-pay.svg`
- Create: `assets/images/payments/google-pay.svg`
- Create: `assets/images/payments/SOURCE.md`
- Modify: `assets/js/site-config.js`

- [ ] Create `assets/images/payments/`.

- [ ] Download the seven exact raw files from:

```text
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/cards/visa.svg
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/cards/mastercard.svg
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/cards/american-express.svg
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/cards/discover.svg
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/apm/paypal.svg
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/wallets/apple-pay.svg
https://raw.githubusercontent.com/datatrans/payment-logos/6538b978b60523224332031bf4ac267730268abb/assets/wallets/google-pay.svg
```

- [ ] Save each file under the exact local filename listed above. Do not recolor, distort, trace, or otherwise edit the logo artwork.

- [ ] Create `SOURCE.md` with:
  - repository name and URL;
  - pinned commit `6538b978b60523224332031bf4ac267730268abb`;
  - the seven source-to-local path mappings;
  - license name `CC-BY-SA-4.0`;
  - license URL `https://creativecommons.org/licenses/by-sa/4.0/`;
  - the access date `2026-07-24`.

- [ ] Add the ordered configuration to `RCForgeConfig` immediately after `demoMode`:

```javascript
paymentMethods: [
  'visa',
  'mastercard',
  'amex',
  'discover',
  'paypal',
  'applepay',
  'googlepay'
], // Demo UI only; production must match the connected payment backend
```

- [ ] Run the asset/configuration test:

```powershell
node --test --test-name-pattern "configured payment methods use valid local SVG assets|site configuration defaults" tests/regression.test.js
```

Expected: PASS for assets and configuration. The renderer test remains red until Task 6.

- [ ] Commit:

```powershell
git add assets/images/payments assets/js/site-config.js tests/regression.test.js
git commit -m "feat: add configured payment brand assets"
```

## Task 6: Replace inline payment SVGs with an accessible allow-list renderer

**Files:**

- Modify: `assets/js/app.js:271`
- Test: `tests/regression.test.js`

- [ ] Delete the entire old `PaymentIcons` object and its `innerHTML` renderer.

- [ ] Add the fixed allow-list:

```javascript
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
```

- [ ] Add the pure filter helper:

```javascript
function getConfiguredPaymentMethods(configured = globalThis.RCForgeConfig?.paymentMethods) {
  if (!Array.isArray(configured)) return [];

  return configured
    .filter(method => Object.hasOwn(PAYMENT_METHODS, method))
    .map(method => ({ key: method, ...PAYMENT_METHODS[method] }));
}
```

- [ ] Rebuild `renderPaymentIcons()` with DOM APIs:
  - call `getConfiguredPaymentMethods()`;
  - call `replaceChildren()` before rendering to make repeated initialization idempotent;
  - create a `ul.payment-list` with `aria-label="Payment methods shown in this demo"`;
  - create one `li.payment-icon` per enabled method;
  - create one `img` per method with `src`, descriptive `alt`, `width="48"`, `height="30"`, `loading="lazy"`, and `decoding="async"`;
  - append the list only when at least one enabled method remains;
  - in demo mode, append a `p.payment-demo-note` whose exact text is `Payment UI preview — no payment is processed.`;
  - if the filtered list is empty and demo mode is false, set the container's `hidden` property to `true`;
  - otherwise ensure `hidden` is `false`;
  - never render configured values that are absent from `PAYMENT_METHODS`.

- [ ] Run the renderer tests:

```powershell
node --test --test-name-pattern "payment rendering uses an allow-list|configured payment methods use valid local SVG assets" tests/regression.test.js
```

Expected: PASS.

- [ ] Run syntax validation:

```powershell
node --check assets/js/app.js
node --check assets/js/site-config.js
```

Expected: no output and exit code 0.

## Task 7: Normalize payment-mark layout across breakpoints

**Files:**

- Modify: `assets/css/main.css:874`
- Modify: `assets/css/responsive.css` inside `@media (max-width: 767px)`
- Modify: `tests/regression.test.js`

- [ ] Extend the payment-rendering regression test to require:
  - `.payment-icons` uses grid layout and right alignment;
  - `.payment-list` uses flex, wrapping, and an eight-pixel gap;
  - `.payment-icon` is a fixed 48×30 white presentation slot;
  - `.payment-icon img` uses `object-fit: contain` and never stretches past its slot;
  - `.payment-demo-note` has readable muted text;
  - the 767px breakpoint centers `.payment-icons` and `.payment-list`.

- [ ] Run the focused test:

```powershell
node --test --test-name-pattern "payment rendering uses an allow-list" tests/regression.test.js
```

Expected: FAIL on the new CSS assertions.

- [ ] Replace the old payment rules in `main.css`:

```css
.payment-icons {
  display: grid;
  justify-items: end;
  gap: 8px;
}
.payment-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.payment-icon {
  width: 48px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3px 5px;
  background: var(--white);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--r-sm);
  opacity: 0.9;
  transition: opacity var(--t-fast);
}
.payment-icon:hover {
  opacity: 1;
}
.payment-icon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.payment-demo-note {
  max-width: 390px;
  margin: 0;
  color: var(--aluminum);
  font-size: 0.7rem;
  line-height: 1.4;
  text-align: right;
}
```

- [ ] Add to the existing 767px breakpoint in `responsive.css`:

```css
.payment-icons {
  justify-items: center;
}
.payment-list {
  justify-content: center;
}
.payment-demo-note {
  text-align: center;
}
```

- [ ] Run the focused test again:

```powershell
node --test --test-name-pattern "payment rendering uses an allow-list" tests/regression.test.js
```

Expected: PASS.

- [ ] Commit:

```powershell
git add assets/js/app.js assets/css/main.css assets/css/responsive.css tests/regression.test.js
git commit -m "fix: render accessible payment badges"
```

## Task 8: Reconcile documentation and run the complete regression

**Files:**

- Modify: `docs/superpowers/specs/2026-07-24-product-card-payment-badges-design.md`
- Create: `output/audit/RCFORGE_PRODUCT_CARD_PAYMENT_2026-07-24.md`
- Verify: all HTML, CSS, JS, JSON, and local assets

- [ ] Update the design specification's visual acceptance language from “八个支付标识” to “七个已配置支付标识”. Add one sentence that Shop Pay is disabled until the operator proves RCForge is a Shopify merchant with Shop Pay activated. Do not change any other approved scope.

- [ ] Run the complete Node regression suite:

```powershell
node --test tests/regression.test.js
```

Expected: all tests pass.

- [ ] Run syntax checks across every local JavaScript file:

```powershell
Get-ChildItem -LiteralPath assets/js -Filter *.js | ForEach-Object {
  node --check $_.FullName
  if ($LASTEXITCODE -ne 0) { throw "Syntax check failed: $($_.FullName)" }
}
```

Expected: all files exit 0.

- [ ] Start a clean local server on port 8023 if one is not already serving this workspace:

```powershell
python -m http.server 8023 --bind 127.0.0.1
```

- [ ] Verify all locally referenced resources over HTTP, including the seven new SVGs. Reuse the existing regression HTTP crawler if present; otherwise collect `/assets/` and `/data/` references from the 25 HTML files and assert every request returns HTTP 200 with a non-empty body.

Expected: 25 HTML pages load, all referenced local assets return 200, and no payment SVG returns HTML or an empty response.

- [ ] Inspect these pages at desktop, tablet, and mobile widths when a browser connector is available:
  - `http://localhost:8023/index.html`
  - `http://localhost:8023/shop.html`
  - `http://localhost:8023/product.html?id=rcf-001`
  - `http://localhost:8023/cart.html`
  - `http://localhost:8023/checkout.html`

Visual acceptance:
  - same-row product prices share a baseline;
  - long titles clamp to two lines without covering ratings;
  - Quick Add and wishlist controls still work;
  - all seven payment marks retain their proportions;
  - desktop payment marks align right and mobile marks center;
  - the demo disclosure is visible and wraps cleanly.

If the connector remains unavailable, document this as an unperformed manual visual check rather than claiming it passed. Automated CSS, DOM, syntax, catalog, and HTTP checks must still pass.

- [ ] Write `output/audit/RCFORGE_PRODUCT_CARD_PAYMENT_2026-07-24.md` with:
  - final product count;
  - deleted product IDs/SKUs, which should be `None`;
  - automated test command and pass count;
  - JavaScript syntax result;
  - HTTP resource result;
  - the seven enabled payment methods;
  - payment asset source/license;
  - whether browser visual validation was performed.

- [ ] Review the final diff for unrelated changes:

```powershell
git status --short
git diff --check
git diff --stat
```

Expected: only the files listed in this plan changed; `git diff --check` returns no errors.

- [ ] Commit documentation and verification evidence:

```powershell
git add docs/superpowers/specs/2026-07-24-product-card-payment-badges-design.md output/audit/RCFORGE_PRODUCT_CARD_PAYMENT_2026-07-24.md
git commit -m "docs: record product and payment badge verification"
```

## Completion gate

Do not report completion until all of the following are true:

- [ ] `data/products.json` still contains 98 products unless the image-integrity gate produced an explicit, reviewed deletion list.
- [ ] Every remaining product has at least one existing, non-empty JPG, PNG, or WebP file under `/assets/images/products/`.
- [ ] Product titles clamp to two lines and price rows align through CSS only.
- [ ] The old inline `PaymentIcons` object and handwritten SVGs are gone.
- [ ] Only the seven configured, allow-listed, locally hosted payment marks render.
- [ ] Unknown payment-method keys are ignored.
- [ ] Demo mode says `Payment UI preview — no payment is processed.`
- [ ] Shop Pay is not shown without proof of an activated Shop Pay merchant integration.
- [ ] The complete regression suite, JavaScript syntax checks, and local HTTP asset checks pass.
- [ ] Any unavailable browser-based visual check is explicitly documented, not inferred.
