// Supabase connection. Leave both empty to run from products.js and reviews.js only.
// Find them in Supabase > Project Settings > API (or Data API).
// Use the "anon" / "publishable" key ONLY. It is safe in the browser because row-level security limits it.
// Never put the service_role / secret key here.
window.SUPABASE = {
  url: 'https://kpzjuwlrjyhwbamckard.supabase.co',     // e.g. 'https://abcd1234.supabase.co'
  anonKey: 'sb_publishable_COAIXHwgJ6l0nqVYXwLwPQ_7ox95dnc', // e.g. 'eyJhbGciOi...' or 'sb_publishable_...'
};

// PayPal (later). Paste the PayPal REST app's Client ID here; the Secret never goes in this file.
window.PAYPAL = { clientId: '' };
