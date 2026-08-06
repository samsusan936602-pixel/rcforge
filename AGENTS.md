# RCForge — Agent Handoff Document

## Project Overview
- **Brand**: RCForge — Tools, Gear & Accessories For RC Enthusiasts
- **Type**: Static e-commerce frontend (no backend, API-ready)
- **Operator**: ORENVA MERCANTILE LLC — 353 N 4th Ave Suite 100, Pocatello, ID 83201, Bannock County
- **Domain**: orenvamercantile.com
- **Support**: support@orenvamercantile.com
- **Stack**: Pure HTML/CSS/JS (no framework, no build step)
- **Products**: 98 SKUs across 6 categories + 4 bundles
- **Images**: 98 unique real product photos (24.1 MB), scraped from Amazon/Bing/Walmart
- **Policies**: 7-day returns/refunds (NOT 30-day), CCPA/CPRA/GDPR/COPPA compliant

## Directory Structure
```
web23/
├── index.html              # Homepage (Hero, 4 categories, Best Sellers, Garage→Track, Newsletter)
├── shop.html               # Product listing with sidebar filters (category/price/rating) + sort
├── product.html            # Product detail (gallery, variants, specs, qty, add to cart, related)
├── cart.html               # Shopping cart with qty controls + order summary
├── checkout.html           # 3-step checkout (contact, shipping, payment) + order summary
├── login.html              # Login form + Google/Apple social login buttons
├── register.html           # Registration form + Terms/Privacy consent checkbox
├── account.html            # Account dashboard (orders, profile, addresses, settings, logout)
├── about.html              # Company story + values grid
├── contact.html            # Contact info + message form
├── learn.html              # 6 article cards (maintenance, setup, racing, beginner, storage, battery)
├── article.html            # Article detail page (Ultimate RC Maintenance Guide)
├── bundles.html            # 4 bundle cards with pricing and includes list
├── policies/
│   ├── privacy.html        # CCPA/CPRA/GDPR/COPPA + Colorado Privacy Act
│   ├── terms.html          # Colorado law, arbitration, class action waiver
│   ├── returns.html        # 7-day return window
│   ├── refund.html         # 7-day refund, 5-7 business day processing
│   ├── shipping.html       # US + international, free over $50
│   ├── cookie.html         # Cookie types, third-party services, management
│   ├── warranty.html       # Product warranty (1-2 years, claim process)
│   ├── accessibility.html  # WCAG 2.1 AA, ADA compliance, screen reader
│   ├── do-not-sell.html    # CCPA/CPRA opt-out form, GPC detection
│   └── faq.html            # Orders, returns, products, account FAQs
├── assets/
│   ├── css/
│   │   ├── main.css        # Design system: CSS vars, navbar, hero, cards, forms, footer (~42KB)
│   │   ├── animations.css  # Keyframes, scroll-reveal, particles, glitch, metal-shine (~10KB)
│   │   └── responsive.css  # 4 breakpoints: 1440, 1023, 767, 479px (~5KB)
│   ├── js/
│   │   ├── api.js          # RCForgeAPI object + CartStore (local fallback, 17 endpoints)
│   │   ├── app.js          # Navbar, scroll reveal, counters, product cards, cart drawer, toast, cookie consent
│   │   ├── auth.js         # Auth object (login, register, logout, profile, password reset)
│   │   ├── cart.js         # Cart page render, checkout page init, qty update, remove
│   │   └── animations.js   # Particles, 3D tilt, parallax, lazy load, timeline, hero zoom
│   ├── icons/              # (empty, reserved for future brand icons)
│   └── images/
│       └── products/       # 98 unique JPG files (rcf_rcf_001.jpg through rcf_rcf_098.jpg + 4 bundles)
├── data/
│   └── products.json       # 98 products, ~93KB, each with: id, sku, name, category, price, images, specs, variants
└── scraper/
    ├── scrape_products.py  # Original product data generator (Unsplash images, now superseded)
    ├── fetch_real_images.py # Real image scraper (Amazon/Bing/Walmart) — current source of truth
    └── fetch_unique_images.py # Earlier Bing-only scraper (superseded by fetch_real_images.py)
```

## Design System

### Color Palette
| Variable | Value | Usage |
|----------|-------|-------|
| `--carbon-black` | `#0a0a0a` | Main background |
| `--graphite` | `#14141a` | Secondary background, cards |
| `--gunmetal` | `#1e1e26` | Card backgrounds |
| `--steel` | `#2a2a35` | Borders, dividers |
| `--steel-light` | `#3a3a48` | Hover borders |
| `--chrome` | `#c0c0c8` | Secondary text |
| `--aluminum` | `#8a8a96` | Muted text |
| `--ash` | `#5a5a66` | Faint text |
| `--racing-red` | `#e10600` | CTA buttons, prices, accents |
| `--amber` | `#ff8c00` | Warnings, sale badges |
| `--neon-green` | `#00ff88` | Stock status, success |
| `--white` | `#ffffff` | Primary text |

### Fonts
- **Display**: Rajdhani (700/600/500/400) — headings, buttons, nav
- **Body**: Inter (300-700) — paragraph text, form inputs
- **Mono**: JetBrains Mono (400-600) — labels, specs, SKUs

### Visual Elements
- Carbon fiber CSS pattern (`repeating-linear-gradient`)
- Metal grid pattern overlay
- Scan line animation on hero
- Particle drift system (amber + red particles)
- Metal shine hover effect (linear-gradient sweep)
- Racing stripe gradient accent

## API Layer (`assets/js/api.js`)

### Configuration
```javascript
const RCForgeAPI = {
  baseURL: '/api/v1',       // Change when backend is deployed
  useLocalData: true,       // Set to false to use real backend
  // ...
};
```

### Endpoints (17 total)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/products` | GET | List products (params: category, subcategory, search, sort, limit, offset) |
| `/products/{id}` | GET | Single product by ID or SKU |
| `/categories` | GET | Category tree with subcategory counts |
| `/cart` | GET/POST/PUT/DELETE | Cart CRUD |
| `/checkout` | POST | Place order |
| `/auth/login` | POST | Login (email, password) |
| `/auth/register` | POST | Register (name, email, password) |
| `/auth/password-reset` | POST | Request reset link |
| `/user/profile` | GET/PUT | Get/update profile |
| `/user/orders` | GET | Order history |
| `/user/wishlist` | GET/POST | Wishlist |
| `/search` | GET | Search products |
| `/newsletter/subscribe` | POST | Newsletter signup |
| `/contact` | POST | Contact form |
| `/products/{id}/reviews` | GET | Product reviews |

### CartStore API
```javascript
CartStore.add(productId, quantity, variant)  // Add to cart
CartStore.update(itemId, quantity)           // Update qty
CartStore.remove(itemId)                     // Remove item
CartStore.clear()                            // Empty cart
CartStore.get()                              // Get raw cart
CartStore.getDetailed()                      // Get cart with product details
CartStore.getTotal()                         // Get cart total
CartStore.getCartLocal()                     // Read from localStorage
```

### LocalStorage Keys
| Key | Value |
|-----|-------|
| `rcforge_token` | Auth JWT token |
| `rcforge_user` | User profile JSON |
| `rcforge_cart` | Cart array JSON |
| `rcforge_wishlist` | Wishlist product IDs |
| `rcforge_orders` | Order history JSON |
| `rcforge_cookie_consent` | "accepted" / "declined" |

## Product Data Schema (`data/products.json`)
```json
{
  "id": "rcf-001",
  "sku": "RCF-MAI-001",
  "name": "RC Cleaning Brush Set",
  "category": "Maintenance",
  "categorySlug": "maintenance",
  "subcategory": "Cleaning",
  "subcategorySlug": "cleaning",
  "price": 19.99,
  "oldPrice": 24.99,
  "rating": 4.8,
  "reviewCount": 342,
  "badge": "Best Seller",
  "images": ["/assets/images/products/rcf_rcf_001.jpg"],
  "description": "Unique product description...",
  "variants": { "label": "Color", "options": ["Black", "Red", "Blue"] },
  "specs": { "Material": "...", "Pieces": "4" },
  "stock": 15,
  "createdAt": "2026-01-15"
}
```

### Category Slugs
| Slug | Name | Count |
|------|------|-------|
| `maintenance` | Maintenance | 28 |
| `storage` | Storage | 24 |
| `racing` | Racing | 16 |
| `car-accessories` | RC Car Accessories | 10 |
| `plane-accessories` | RC Plane Accessories | 8 |
| `boat-accessories` | RC Boat Accessories | 8 |
| Bundles (various) | Bundles | 4 |

## Key Pages — Features

### index.html
- Scroll progress bar
- Transparent→solid navbar on scroll
- Hero with scan line + particles + zoom on scroll
- 4 category cards with metal shine hover
- Best Sellers loaded via API (top 5 by rating)
- Garage To Track timeline (4 steps, scroll reveal)
- Newsletter form
- Payment icons (8 SVG: Visa, MC, Amex, Discover, PayPal, Apple Pay, Google Pay, Shop Pay)
- Cookie consent banner

### shop.html
- Sidebar filters: category checkboxes, price range, rating
- Sort dropdown: popularity, price asc/desc, newest
- URL param `?category=` for direct category links
- Product grid (3 columns desktop, 2 tablet, 1 mobile)

### product.html
- URL param `?id=` for product ID
- Image gallery with thumbnails
- Variant selector (color/size)
- Quantity selector
- Add to Cart + Buy Now buttons
- Specs table
- Stock status indicator
- Related products (same category, 4 items)
- Trust badges (free shipping, 7-day returns, secure checkout)

### cart.html
- Cart items with qty controls + remove
- Order summary (subtotal, shipping FREE, tax 7.5%, total)
- Empty cart state

### checkout.html
- 3-step form: Contact → Shipping Address → Payment
- Payment method selection (Card, PayPal, Apple Pay, Google Pay)
- Card fields (number, expiry, CVV, name)
- Order summary sidebar
- Redirects to cart.html if cart empty

### login.html / register.html
- Form validation (email, password min 6, confirm match)
- Google + Apple social login buttons (SVG icons)
- Forgot password link
- Terms/Privacy checkbox (register only)
- Redirects to account.html on success

### account.html
- Auth guard (redirects to login if not authenticated)
- Sidebar tabs: Orders, Profile, Addresses, Settings
- Order history from localStorage
- Profile edit form
- Password change
- Account deletion (danger zone)
- Logout button

## Script Include Order (ALL pages)
```html
<script src="/assets/js/api.js"></script>
<script src="/assets/js/app.js"></script>
<script src="/assets/js/cart.js"></script>   <!-- cart pages also need this -->
<script src="/assets/js/auth.js"></script>    <!-- login/register/account also need this -->
<script src="/assets/js/animations.js"></script>
```

## Known Issues & TODOs

1. **No second product image**: Each product has only 1 image. Consider adding gallery images.
2. **Social login is stub**: `socialLogin()` shows toast "coming soon". Needs OAuth integration.
3. **Search not wired**: No search bar in navbar. `/search` endpoint exists but no UI.
4. **Reviews empty**: `/products/{id}/reviews` returns empty. No review UI on product page.
5. **No wishlist UI**: Wishlist API exists but no wishlist page or heart buttons on products.
6. **Tax rate hardcoded**: 7.5% in cart.js — should be dynamic by state.
7. **No order confirmation page**: Checkout redirects to account.html. Consider a thank-you page.
8. **Article page static**: Only one article template. All `?id=` params show same content.
9. **Bundles use remote Unsplash images**: `bundles.html` hero images are still Unsplash URLs, not local.

## Backend Integration Guide

To connect a real backend:

1. In `assets/js/api.js`, set `useLocalData: false`
2. Set `baseURL` to your API URL (e.g., `https://api.rcforge.com/v1`)
3. Implement all 17 endpoints server-side matching the request/response format
4. The local data handlers in `localRequest()` serve as the spec for expected behavior
5. Auth uses Bearer token in `Authorization` header
6. Cart is stored server-side (not just localStorage) when authenticated
7. Product data format matches `data/products.json` schema exactly

## Local Preview
```bash
cd E:\web\web23
python -m http.server 8023
# Visit http://localhost:8023
```

## Policy Compliance Notes
- **Colorado Privacy Act (CPA)**: Privacy policy includes all CPA rights
- **CCPA/CPRA**: California consumer rights included
- **GDPR**: Legal basis, data transfer, international user clauses
- **COPPA**: No collection from children under 13
- **7-day returns**: All return/refund policies use 7 days (NOT 30)
- **Arbitration**: Binding arbitration in Pocatello, Idaho; Idaho law; court venue serving Bannock County
- **Class action waiver**: Included in Terms of Service
