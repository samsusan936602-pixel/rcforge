# Production Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the static RCForge storefront to the supplied EC2 host, connect `orenvamercantile.com` through Cloudflare, and configure production email routing and Brevo sender authentication.

**Architecture:** Nginx serves the repository's static files on the EC2 instance. Cloudflare provides authoritative DNS, proxying, edge TLS, and inbound email routing to the nominated Gmail inbox. Brevo sends outbound application/support mail after its DNS authentication records verify.

**Tech Stack:** Static HTML/CSS/JavaScript, Amazon EC2, Ubuntu/Nginx, Cloudflare DNS and Email Routing API, Brevo transactional email API.

---

### Task 1: Inspect current production state

**Files:**
- Read: `E:\web\web23\index.html`
- Read: `E:\web\web23\data\products.json`
- Read: `/etc/os-release`, `/etc/nginx/sites-enabled/*` on the EC2 host

- [ ] **Step 1: Confirm local storefront is deployable and includes the real product catalogue**

Run: `rg -n 'RCForge|products.json' index.html assets/js data/products.json`

Expected: Homepage references the existing catalogue and `data/products.json` contains product records.

- [ ] **Step 2: Inspect the EC2 host without changing state**

Run: `ssh -i <key> ubuntu@13.52.246.124 'hostnamectl; sudo nginx -T'`

Expected: Identify OS, web server status, and any existing site configuration before overwriting anything.

### Task 2: Configure secure static hosting

**Files:**
- Create on host: `/etc/nginx/sites-available/orenvamercantile.com`
- Create on host: `/var/www/orenvamercantile.com/`

- [ ] **Step 1: Install and enable Nginx if absent**

Run: `sudo apt-get update && sudo apt-get install -y nginx && sudo systemctl enable --now nginx`

Expected: Nginx service is active.

- [ ] **Step 2: Upload the static application excluding repository metadata and local audit output**

Run: `scp -i <key> -r <site-files> ubuntu@13.52.246.124:/var/www/orenvamercantile.com/`

Expected: All site pages, scripts, product data, and locally hosted product images are present on the server.

- [ ] **Step 3: Enable the production virtual host**

Run: `sudo nginx -t && sudo systemctl reload nginx`

Expected: Nginx reports a valid configuration and returns the homepage for the server IP.

### Task 3: Configure Cloudflare domain, security, and TLS

**Files:**
- External configuration: Cloudflare zone `orenvamercantile.com`

- [ ] **Step 1: Read zone settings and DNS records before mutation**

Run: `GET /zones?name=orenvamercantile.com`, then `GET /zones/{zone_id}/dns_records`

Expected: Preserve all unrelated records and identify the correct zone ID.

- [ ] **Step 2: Point apex and www to the EC2 public IP**

Run: `PUT/POST Cloudflare DNS A records for @ and www -> 13.52.246.124, proxied=true`

Expected: `orenvamercantile.com` and `www.orenvamercantile.com` resolve through Cloudflare.

- [ ] **Step 3: Configure edge settings for a public storefront**

Run: `PATCH zone settings: SSL full, always-use-https on, bot fight mode off, AI scraper blocking off when available`

Expected: HTTPS is enforced without AI/bot challenges blocking legitimate crawlers; baseline managed security remains enabled.

### Task 4: Configure inbound and outbound email

**Files:**
- External configuration: Cloudflare Email Routing for `orenvamercantile.com`
- External configuration: Brevo sender/domain authentication

- [ ] **Step 1: Enable Cloudflare Email Routing and create the support route**

Run: `POST email routing rule: support@orenvamercantile.com -> Brookfield.Lebsack84@gmail.com`

Expected: Cloudflare displays the Gmail destination as pending verification or verified, and required MX/TXT records are present.

- [ ] **Step 2: Create the Brevo sender identity and obtain its authentication records**

Run: `POST Brevo sender for support@orenvamercantile.com; GET sender/domain validation requirements`

Expected: SPF/DKIM verification values are available without overwriting Cloudflare Email Routing MX records.

- [ ] **Step 3: Add Brevo validation records and a DMARC policy record, merging safely with existing SPF**

Run: `POST Cloudflare DNS records using Brevo-provided values`

Expected: Brevo shows the sender/domain as authenticated after DNS propagation. The Gmail SMTP confirmation remains excluded.

### Task 5: Verify end-to-end production behavior

**Files:**
- Verify: `https://orenvamercantile.com/`
- Verify: `https://www.orenvamercantile.com/`

- [ ] **Step 1: Verify both hostnames and HTTPS**

Run: `curl -IL https://orenvamercantile.com/` and `curl -IL https://www.orenvamercantile.com/`

Expected: HTTPS returns 200 and www redirects to the canonical apex (or serves the canonical site).

- [ ] **Step 2: Verify product image and JSON catalogue responses**

Run: `curl -I https://orenvamercantile.com/data/products.json` and `curl -I https://orenvamercantile.com/assets/images/products/rcf_rcf_001.jpg`

Expected: Both return HTTP 200 with appropriate content types.

- [ ] **Step 3: Record only remaining user action**

Expected: If Cloudflare needs mailbox ownership confirmation, complete the message sent to Gmail; complete Gmail SMTP authentication separately as requested.
