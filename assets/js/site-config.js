/**
 * RCForge Site Configuration
 * All values default to safe demo mode.
 * Override these before production launch.
 */
var RCForgeConfig = {
  demoMode: true,           // Set to false for production
  brandName: 'RCForge',
  legalName: 'ORENVA MERCANTILE LLC',
  paymentMethods: [
    'visa',
    'mastercard',
    'amex',
    'discover',
    'paypal',
    'applepay',
    'googlepay'
  ],                        // Demo UI only; production must match the connected payment backend
  siteURL: 'https://orenvamercantile.com',
  shareImage: '/assets/images/products/rcf_rcf_001.jpg',
  analyticsId: '',          // Set to 'G-XXXXXXXXXX' for Google Analytics
  supportEmail: 'support@orenvamercantile.com',
  telephone: '',            // Set to real phone number when verified
  privacyEmail: 'support@orenvamercantile.com',
  legalEmail: 'support@orenvamercantile.com',
  businessAddress: {
    street: '353 N 4th Ave Suite 100',
    city: 'Pocatello',
    state: 'ID',
    postalCode: '83201',
    county: 'Bannock County',
    country: 'US'
  }
};
