# RCForge Static Store Safety Remediation Design

Date: 2026-07-23
Status: Proposed for implementation
Selected approach: A — production-safe static demo

## 1. Objective

Remediate the findings in `output/audit/RCFORGE_REGRESSION_2026-07-23.md` while preserving the existing pure HTML/CSS/JavaScript architecture and API-ready boundary.

The resulting site must be safe and internally consistent as a static demo:

- It must not collect, store, or imply processing of real payment credentials.
- Local orders must contain accurate product prices, shipping, estimated tax, and total.
- Forms that have no backend must not claim that data was sent.
- Broken content, accessibility semantics, SEO metadata, and high-risk responsive rules must be corrected.
- Production-only claims must be removed or qualified until real services and business contact details are configured.

## 2. Non-goals

- Connecting a real payment processor.
- Creating a backend, email service, shipping carrier integration, OAuth integration, or tax service.
- Inventing a production domain, inbox, telephone number, business registration, or warehouse capability.
- Replacing authentic product photography with generated imagery.
- Converting the project to a framework or adding a build requirement.

## 3. Safety boundary

`RCForgeAPI.useLocalData === true` defines demo mode.

In demo mode:

- Checkout creates a local demo order.
- The primary CTA says “Place Demo Order”.
- No card-number, expiry, CVV, payment-token, or billing credential is requested or stored.
- Only the selected mock payment method name may be stored.
- Contact, newsletter, password-reset, social-login, and privacy-request flows must explicitly state whether they are local-only or unavailable.
- The UI must not promise email, tracking, loyalty points, real payment processing, or shipment.

When `useLocalData` is later set to `false`, the existing API boundary remains available, but production payment UI is still out of scope until a provider-owned tokenization flow is implemented.

## 4. Architecture

### 4.1 Commerce calculation module

Add a small browser-compatible module, `assets/js/commerce.js`, loaded before `api.js`.

It owns pure, testable functions:

- `getStateTaxRate(state)`
- `getShippingCost(subtotal)`
- `calculateQuote(items, state)`
- `sanitizeCustomerData(formData)`
- `buildOrderItems(cart, products)`

Rules:

- U.S. standard shipping is free at or above $50 and $6.99 below $50.
- Tax is shown as an estimate using the existing state-rate table.
- Unknown/empty states produce zero estimated tax and a visible “calculated after state selection” label.
- Every monetary result is rounded to two decimals.
- Order items store the product price used for the quote.
- Customer data is allow-listed to email, name, phone, and U.S. shipping-address fields.

The local API recalculates the order from cart product data. It does not trust caller-supplied totals.

### 4.2 Checkout flow

The checkout summary is rendered from `calculateQuote()` and rerendered when the state changes.

The demo payment section:

- Keeps method selection for layout testing.
- Removes all real card credential fields.
- Shows an explicit demo notice.
- Uses semantic radio controls or keyboard-operable buttons.
- Submits only customer/shipping data and the selected mock method.

On success:

- The order is saved with non-zero item prices and consistent totals.
- The cart is cleared.
- The user is redirected to `thank-you.html?order=<id>`.
- The thank-you page reads only an existing local order by ID.
- Unknown, missing, or fabricated order IDs redirect to the cart or home page; query-string totals are never trusted.

### 4.3 Content data

Move the six article records to `data/articles.json`.

`article.html` loads the requested article by ID and falls back to the maintenance guide only for an unknown ID. It creates the article image, headings, and paragraphs with DOM APIs; all user-visible article strings are assigned with `textContent`. All apostrophes are valid JSON, and every article has a `sections` array.

The broken battery image is replaced with the existing local LiPo storage product image `/assets/images/products/rcf_rcf_045.jpg`. No generated substitute is used.

### 4.4 Demo-only forms

Contact and newsletter forms retain their UI but return an honest local-demo message. They do not claim delivery, subscription, response times, or email confirmation.

Do Not Sell continues to:

- Honor GPC.
- Store only a local request record.
- Explain that no server submission occurred.
- Avoid promising completion until a real privacy endpoint or verified inbox exists.

Analytics initialization changes from “anything except declined” to explicit opt-in: it may run only when consent equals `accepted`.

### 4.5 Accessibility

Apply the following across all 25 pages:

- Add accessible names to search, account, cart, social-login, and close controls.
- Associate visible labels using `for`/`id`, or wrap the input when appropriate.
- Replace clickable `div`/`span` controls with semantic `button` elements.
- Use radio controls for payment methods and buttons for product variants/thumbnails/star rating.
- Add keyboard support and `aria-expanded` for mobile/search/cart controls.
- Add `:focus-visible` styles that meet UI contrast requirements.
- Add `:focus-within` support for the desktop Shop dropdown.
- Add one static `<h1>` to Account, Bundles, Contact, and Learn. Product retains its runtime `<h1>` because its name is data-driven.
- Keep the existing reduced-motion implementation.
- Update the Accessibility Statement to describe implemented support accurately and list remaining limitations without claiming completed WCAG/ADA certification.

### 4.6 Responsive behavior

Add responsive rules for:

- Wishlist: 4 columns desktop, 2 tablet, 1 mobile.
- Search dropdown: `min(360px, calc(100vw - 24px))`.
- Policy tables: an explicit horizontal-scroll wrapper on narrow screens.
- Payment-method controls and order rows: wrap without horizontal overflow.
- Long product/order text: allow safe wrapping.

No visual redesign is introduced.

### 4.7 SEO and site identity

Because no owned production domain or verified contact details were supplied, the implementation must not invent them.

Changes:

- Centralize deployment-dependent values in `assets/js/site-config.js`.
- Default `siteURL`, support email, legal email, telephone, and physical service claims to empty/unconfigured values.
- In demo mode, show a visible “Demo Store — no real orders or payments are processed” notice.
- Remove or qualify policy claims that require real shipping, processors, email delivery, loyalty points, audits, or verified accessibility conformance.
- Add static meta descriptions to the ten policy pages.
- Use an existing local authentic product image as the fallback share image; remove the missing `og-default.jpg` reference.
- Inject canonical/absolute Open Graph URLs only when `siteURL` is configured.
- Remove the invalid relative sitemap reference from `robots.txt` while the domain is unconfigured.
- Replace `sitemap.xml` with a valid empty `<urlset>` containing a deployment comment, and omit the Sitemap directive from `robots.txt` until `siteURL` is configured. Do not publish relative `<loc>` values.

A production sitemap with all 98 product URLs remains a deployment task because it requires a real absolute origin.

### 4.8 Product and review consistency

- Load locally submitted reviews on product-page initialization.
- Calculate the visible local review count from displayed seed reviews plus local reviews.
- Do not emit `aggregateRating` structured data unless the displayed review data supports it.
- Render user review text with `textContent`, not `innerHTML`.
- Keep API review placeholders honest when no backend data exists.

### 4.9 Images

- Correct file extensions/MIME mismatches only where a byte-preserving rename and data-reference update are safe.
- Remove unreferenced duplicate-format leftovers after verifying they are unused.
- Replace the confirmed three-way duplicate product image only with semantically correct, authentic existing imagery; otherwise retain the asset and document it as a content-source blocker.
- Add `width` and `height` attributes where dimensions are known.
- Do not invent, draw, or generate product imagery.

## 5. Data flow

### Cart to order

1. Cart stores product ID, quantity, variant, and item ID.
2. Checkout loads current products and cart.
3. Commerce module joins cart items to product prices.
4. Commerce module calculates subtotal, shipping, estimated state tax, and total.
5. Submit handler sends only allow-listed customer data plus mock payment method.
6. Local API recalculates the quote independently and constructs the order.
7. Local API saves the safe order and clears the cart.
8. Thank-you page looks up the saved order by ID.

### Consent to analytics

1. GPC is evaluated first.
2. GPC forces consent to `declined`.
3. Analytics loads only when consent is exactly `accepted` and a real analytics ID exists.
4. Accepting cookies triggers analytics initialization once.

## 6. Error handling

- Missing products or corrupt cart entries are excluded and surfaced as a non-blocking notice.
- Empty cart redirects away from checkout.
- Checkout submit failures restore the submit button and retain the cart.
- Invalid order IDs never display confirmation data.
- A failed article-data fetch replaces the article body with the heading “Article unavailable” and a link back to `learn.html`; an unknown ID renders the maintenance guide.
- localStorage JSON reads use guarded parsing and safe defaults.
- Demo-only form actions never report network success.

## 7. Testing strategy

Use Node’s built-in test runner so the static project gains tests without a framework or build system.

Automated regression coverage:

- Commerce math: under/over-$50 shipping, known/unknown state, rounding.
- Safe customer allow-list: card-like fields are rejected.
- Order construction: item prices and totals are non-zero and consistent.
- Variant cart updates affect only the selected item ID.
- Thank-you logic rejects unknown orders.
- Article JSON parses and contains six complete records.
- Every external and inline JavaScript block parses.
- Every HTML page has `<main>`, title, meta description, and required script order.
- Form controls have accessible names/labels.
- Mouse-only `div/span onclick` patterns are absent from core controls.
- All referenced local assets exist.
- Product image references match actual file formats after normalization.
- Return-policy wording remains seven days.
- Sitemap/robots do not publish invalid relative production URLs.

Browser verification, once Opera is connected:

- Desktop: 1440×900.
- Tablet: 1024×768 and 768×1024.
- Mobile: 390×844 and 320×568.
- Core flow: search → product → variant → cart → checkout → thank-you → account.
- Keyboard flow: nav dropdown, search, mobile menu, cart drawer, variants, payment method, forms.

## 8. Acceptance criteria

The implementation is accepted when:

1. Automated regression tests pass from a clean local server run.
2. No card credential field is submitted or stored.
3. Local order totals match the checkout summary.
4. Article scripts/data parse and all six IDs render.
5. Contact/newsletter/payment language is explicitly demo-only.
6. GPC and explicit consent prevent pre-consent analytics.
7. The measured accessibility defects targeted in this design are eliminated or accurately documented.
8. No missing local asset or known remote 404 remains in a core page.
9. SEO does not claim an unowned domain or reference a missing share image.
10. Source remains pure HTML/CSS/JS with no build step.

## 9. Production blockers that remain external

Even after this implementation, public commerce launch still requires:

- An owned production domain.
- Verified support/privacy/legal email inboxes and a real telephone number.
- A backend order system.
- Payment-provider tokenization and server-side payment confirmation.
- Authoritative tax and shipping services.
- Email/notification delivery.
- Final legal review of policies and business claims.
- Browser-based visual verification if Opera remains disconnected.
