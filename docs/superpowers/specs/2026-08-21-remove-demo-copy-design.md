# Remove Demo Copy Design

## Goal

Remove every customer-visible "Demo" and "no real orders/payments" disclosure from the RCForge storefront, including the global banner shown on all pages.

## Scope

- Remove the dynamic demo-site banner and its initialization from `assets/js/app.js`.
- Replace customer-facing demo labels, descriptions, confirmation copy, and toasts across HTML and JavaScript with neutral language.
- Preserve truthful error handling: unavailable static actions must say that the request cannot currently be completed, rather than falsely confirming payment, fulfillment, email delivery, or account changes.
- Remove obsolete CSS selectors and revise regression tests to prohibit the removed copy.
- Exclude internal project documentation and historical audit files from customer-facing copy changes.

## Acceptance Criteria

1. No rendered HTML or JavaScript text contains `Demo storefront`, `Demo Checkout`, `Demo only`, `Demo Order`, `Place Demo Order`, or the global no-real-orders disclaimer.
2. The global page initialization does not create `.demo-site-banner`.
3. Checkout, forms, account controls, policy copy, and thank-you page use neutral copy without claiming live payment, email, shipment, or account-update completion.
4. Regression tests confirm the forbidden customer-facing phrases are absent.
5. The updated static files are uploaded to the Alibaba Cloud origin and publicly verified through Cloudflare.
