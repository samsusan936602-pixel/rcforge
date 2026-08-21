/**
 * RCForge Commerce Logic Module
 * Pure functions for shipping, tax, order construction, and data sanitization.
 * Works in browser (global RCForgeCommerce), Node.js (module.exports), and vm sandboxes.
 */

var RCForgeCommerce = (function () {

  // State tax rates (2026)
  var STATE_TAX_RATES = {
    'AL': 0.04, 'AK': 0.00, 'AZ': 0.056, 'AR': 0.065, 'CA': 0.0725,
    'CO': 0.029, 'CT': 0.0635, 'DE': 0.00, 'FL': 0.06, 'GA': 0.04,
    'HI': 0.04, 'ID': 0.06, 'IL': 0.0625, 'IN': 0.07, 'IA': 0.06,
    'KS': 0.065, 'KY': 0.06, 'LA': 0.0445, 'ME': 0.055, 'MD': 0.06,
    'MA': 0.0625, 'MI': 0.06, 'MN': 0.0688, 'MS': 0.07, 'MO': 0.0423,
    'MT': 0.00, 'NE': 0.055, 'NV': 0.0685, 'NH': 0.00, 'NJ': 0.0663,
    'NM': 0.0513, 'NY': 0.04, 'NC': 0.0475, 'ND': 0.05, 'OH': 0.0575,
    'OK': 0.045, 'OR': 0.00, 'PA': 0.06, 'RI': 0.07, 'SC': 0.06,
    'SD': 0.045, 'TN': 0.07, 'TX': 0.0625, 'UT': 0.0485, 'VT': 0.06,
    'VA': 0.043, 'WA': 0.065, 'WV': 0.06, 'WI': 0.05, 'WY': 0.04,
    'DC': 0.06
  };

  function getShippingCost(subtotal) {
    if (subtotal >= 50) return 0;
    return 6.99;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function calculateQuote(items, stateCode) {
    var subtotal = 0;
    for (var i = 0; i < items.length; i++) {
      subtotal += items[i].price * items[i].quantity;
    }
    subtotal = round2(subtotal);

    var shipping = getShippingCost(subtotal);

    var taxRate = 0;
    if (stateCode && Object.prototype.hasOwnProperty.call(STATE_TAX_RATES, stateCode)) {
      taxRate = STATE_TAX_RATES[stateCode];
    }

    var tax = round2(subtotal * taxRate);
    var total = round2(subtotal + shipping + tax);

    return {
      subtotal: subtotal,
      shipping: shipping,
      taxRate: taxRate,
      tax: tax,
      total: total
    };
  }

  function sanitizeCustomerData(data) {
    var safe = {};
    if (data && typeof data.email === 'string') {
      safe.email = data.email.trim();
    }
    if (data && typeof data.state === 'string') {
      safe.state = data.state;
    }
    return safe;
  }

  function buildOrderItems(cartEntries, products) {
    var productMap = {};
    for (var i = 0; i < products.length; i++) {
      productMap[products[i].id] = products[i];
    }

    var items = [];
    for (var j = 0; j < cartEntries.length; j++) {
      var entry = cartEntries[j];
      var product = productMap[entry.productId];
      if (!product) continue;

      items.push({
        itemId: entry.itemId,
        productId: entry.productId,
        name: product.name,
        price: product.price,
        quantity: entry.quantity,
        variant: entry.variant || null
      });
    }
    return items;
  }

  return {
    STATE_TAX_RATES: STATE_TAX_RATES,
    getShippingCost: getShippingCost,
    round2: round2,
    calculateQuote: calculateQuote,
    sanitizeCustomerData: sanitizeCustomerData,
    buildOrderItems: buildOrderItems
  };
})();

// Node.js / CommonJS compatibility
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RCForgeCommerce;
}