# RCForge Public Business Identity Update

Date: 2026-08-06

## Public identity applied

- Storefront brand: RCForge
- Legal operator: ORENVA MERCANTILE LLC
- Business address: 353 N 4th Ave Suite 100, Pocatello, ID 83201
- County: Bannock County
- Website: https://orenvamercantile.com
- Verified support inbox: support@orenvamercantile.com

The public identity was added to site configuration, structured data, contact
content, all 25 page footers, policy contacts, terms, sitemap, and robots.txt.

## Sensitive information handling

No personal taxpayer identifier, Social Security number, full birth date,
credit score, personal residential address, or company tax identifier was
added to the public site or saved in Product Design context. The public pages
also have a regression gate that rejects private identity field labels.

## Content corrections

- Removed the previous Denver company identity and fictitious telephone number.
- Removed unverified departmental inboxes; all public contact routes use the
  verified support inbox.
- Identified the Pocatello location as a business address, not a warehouse or
  return destination.
- Updated the governing-law and dispute venue text to Idaho and Bannock County.
- Kept RCForge as the customer-facing brand while identifying the legal
  operator explicitly.
- Kept the storefront's demo-only order, payment, form, warranty, and shipping
  disclosure intact.

## Verification

- Node regression suite: 29 passed, 0 failed
- JavaScript syntax checks: 9 passed, 0 failed
- HTML pages checked: 25
- Local HTTP resources checked: 144
- HTTP failures or empty responses: 0
- Contact and terms preview routes: HTTP 200

Browser screenshot verification was not performed because the Product Design
in-app browser and approved Chrome control surface were unavailable. Automated
content, syntax, resource, and server checks were completed instead.

## Legal review note

The policy text now matches the supplied public operator location, but the
terms and privacy documents remain templates and should be reviewed by
qualified counsel before production use.
