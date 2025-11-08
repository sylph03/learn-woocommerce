if (typeof window.BlankConfig === 'undefined' && typeof BlankConfig !== 'undefined') {
  window.BlankConfig = BlankConfig;
}

if (window.BlankConfig && typeof window.storeApiNonce === 'undefined') {
  window.storeApiNonce = window.BlankConfig.nonce || '';
}

if (window.BlankConfig && typeof window.storeApiRoot === 'undefined') {
  window.storeApiRoot = window.BlankConfig.apiRoot || '/wp-json/wc/store/v1/';
}

console.log("Blank WooCommerce theme loaded", window.BlankConfig)