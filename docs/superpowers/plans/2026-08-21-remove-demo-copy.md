# Remove Demo Copy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove customer-visible demo disclosures without claiming that unavailable static-only actions have completed.

**Architecture:** Delete the global disclosure renderer instead of hiding it with CSS. Replace demo labels in static pages and JavaScript fallbacks with concise neutral labels or a truthful generic failure message. A regression test scans customer-facing HTML and JavaScript sources for forbidden phrases.

**Tech Stack:** Static HTML, vanilla JavaScript, Node.js built-in test runner, Nginx on Alibaba Cloud Linux, Cloudflare DNS/CDN.

---

### Task 1: Add a regression gate for forbidden storefront copy

**Files:**
- Modify: `E:\web\web23\tests\regression.test.js:691-707`

- [ ] **Step 1: Replace the outdated demo-disclosure test with this source scan**

```js
test('customer-facing sources do not disclose the storefront as a demo', () => {
  const customerSources = [
    ...getHtmlFiles(),
    ...fs.readdirSync(path.join(projectRoot, 'assets', 'js'))
      .filter(name => name.endsWith('.js'))
      .map(name => path.join(projectRoot, 'assets', 'js', name))
  ];
  const forbidden = /Demo storefront|Demo Checkout|Demo Payment|Demo only|Demo Order|Place Demo Order|Payment UI preview|About This Demo|static demo|test order/i;

  for (const sourcePath of customerSources) {
    assert.doesNotMatch(fs.readFileSync(sourcePath, 'utf8'), forbidden, sourcePath);
  }
});
```

- [ ] **Step 2: Run the targeted test to prove it fails on the old copy**

Run: `node --test tests/regression.test.js`

Expected: FAIL naming customer-facing files containing forbidden demo copy.

### Task 2: Remove global and static-action demo language

**Files:**
- Modify: `E:\web\web23\assets\js\app.js:313-474`
- Modify: `E:\web\web23\assets\js\api.js:230-314`
- Modify: `E:\web\web23\assets\js\cart.js:150-213`
- Modify: `E:\web\web23\assets\js\site-config.js:1-18`
- Modify: `E:\web\web23\index.html:328`
- Modify: `E:\web\web23\contact.html:55,130`
- Modify: `E:\web\web23\login.html:105,109`
- Modify: `E:\web\web23\register.html:106`
- Modify: `E:\web\web23\account.html:85`
- Modify: `E:\web\web23\assets\css\main.css:919,1286-1311`

- [ ] **Step 1: Delete the complete `showDemoBanner()` block and its initialization call**

Delete `// ===== Demo Disclosure =====` through the end of `showDemoBanner()` and delete `showDemoBanner();` from the DOM-ready handler.

- [ ] **Step 2: Apply these exact neutral customer-facing replacements**

```text
Payment options
Payment processing is currently unavailable.
We’re unable to complete that request right now. Please contact support@orenvamercantile.com.
Order received
Order total
Place order
```

Keep fallback API methods unsuccessful when no backend is configured; change only their customer-visible text.

- [ ] **Step 3: Delete obsolete `.demo-site-banner`, `.demo-notice`, and `.payment-demo-note` selectors after removing their callers**

### Task 3: Update checkout, policies, and order confirmation copy

**Files:**
- Modify: `E:\web\web23\checkout.html:76-92`
- Modify: `E:\web\web23\thank-you.html:6-132`
- Modify: `E:\web\web23\policies\accessibility.html:88`
- Modify: `E:\web\web23\policies\cookie.html:70`
- Modify: `E:\web\web23\policies\do-not-sell.html:124`

- [ ] **Step 1: Replace payment labels with `Payment Method`, brand names, and `Place order`; remove the `demo-notice` block**

- [ ] **Step 2: Replace `Demo Order Created`, `About This Demo`, `Demo total`, and `Demo` status with `Order received`, `Order details`, `Order total`, and `Pending`**

- [ ] **Step 3: Describe local payment-brand images factually in policy content and use the neutral unavailable-request message for privacy feedback**

### Task 4: Verify and publish the changed copy

**Files:**
- Verify: `E:\web\web23\tests\regression.test.js`
- Deploy: Alibaba Cloud host `8.221.104.147`

- [ ] **Step 1: Run source scan and regression tests**

```powershell
rg -n -i --glob '*.html' --glob '*.js' 'demo storefront|demo checkout|demo payment|demo only|demo order|place demo order|payment ui preview|about this demo|static demo|test order' .
node --test tests/regression.test.js
```

Expected: source scan returns no customer-facing matches and the test suite passes.

- [ ] **Step 2: Upload only modified HTML, JavaScript, CSS, and policy files to `/var/www/orenvamercantile.com/` over SFTP, retaining products and data**

- [ ] **Step 3: Verify Cloudflare delivery with `curl` for the homepage and then search the response for `Demo storefront`**

- [ ] **Step 4: Commit only changed scoped files**

```powershell
git add assets/js/app.js assets/js/api.js assets/js/cart.js assets/js/site-config.js assets/css/main.css checkout.html thank-you.html index.html contact.html login.html register.html account.html policies/accessibility.html policies/cookie.html policies/do-not-sell.html tests/regression.test.js
git commit -m "fix: remove storefront demo disclosures"
```
