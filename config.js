// Supabase connection. Leave both empty to run from products.js and reviews.js only.
// Find them in Supabase > Project Settings > API (or Data API).
// Use the "anon" / "publishable" key ONLY. It is safe in the browser because row-level security limits it.
// Never put the service_role / secret key here.
window.SUPABASE = {
  url: 'https://kpzjuwlrjyhwbamckard.supabase.co',     // e.g. 'https://abcd1234.supabase.co'
  anonKey: 'sb_publishable_COAIXHwgJ6l0nqVYXwLwPQ_7ox95dnc', // e.g. 'eyJhbGciOi...' or 'sb_publishable_...'
};

// PayPal REST app Client ID (public). The Secret never goes in this file: it lives in Supabase > Edge Functions > Secrets.
// Live ID: real payments. It must match PAYPAL_CLIENT_ID and PAYPAL_ENV=live in Supabase.
// Sandbox ID for testing: BAAfVsYkSUqXL_1fueKT1sxmPrB7xgkKAAfGYboZPE86XMhDZ1pa2jM7tPL6jQVB9VeNYcrxNX0wH5aI_o
window.PAYPAL = { clientId: 'BAAGXanVVe9wjrGsgNRglC0KWSvfoekMikqXyCrAhabdKwHMrmq54F10d_D-B1LwESQRwZw2kzcnZX4XIU' };
