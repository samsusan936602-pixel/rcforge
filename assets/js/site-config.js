/**
 * RCForge Site Configuration
 * All values default to safe demo mode.
 * Override these before production launch.
 */
var RCForgeConfig = {
  demoMode: true,           // Set to false for production
  paymentMethods: [
    'visa',
    'mastercard',
    'amex',
    'discover',
    'paypal',
    'applepay',
    'googlepay'
  ],                        // Demo UI only; production must match the connected payment backend
  siteURL: '',              // Set to 'https://yourdomain.com' when domain is owned
  shareImage: '/assets/images/products/rcf_rcf_001.jpg',
  analyticsId: '',          // Set to 'G-XXXXXXXXXX' for Google Analytics
  supportEmail: '',         // Set to 'support@rcforge.com' when inbox is verified
  telephone: '',            // Set to real phone number when verified
  privacyEmail: '',         // Set to 'privacy@rcforge.com' when inbox is verified
  legalEmail: ''            // Set to 'legal@rcforge.com' when inbox is verified
};
