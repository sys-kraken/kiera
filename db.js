// Loads products and approved reviews from Supabase (when config.js is filled in), then starts the shop.
// If Supabase is off or unreachable, the shop runs from products.js and reviews.js as before.
(() => {
  const cfg = window.SUPABASE || {};
  const on = !!(cfg.url && cfg.anonKey);
  const base = on ? cfg.url.replace(/\/+$/, '') + '/rest/v1/' : '';
  // New publishable keys go only in the apikey header; legacy anon JWTs also go in Authorization.
  const headers = extra => ({ apikey: cfg.anonKey, ...(cfg.anonKey.startsWith('eyJ') && { Authorization: 'Bearer ' + cfg.anonKey }), ...extra });
  const timeout = ms => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };

  window.DB = {
    on,
    async select(path) {
      const r = await fetch(base + path, { headers: headers(), signal: timeout(6000) });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
      return r.json();
    },
    // Upload a file to a storage bucket (report photos); the bucket's policies decide what's allowed
    async upload(bucket, path, blob) {
      const r = await fetch(cfg.url.replace(/\/+$/, '') + `/storage/v1/object/${bucket}/${path}`, {
        method: 'POST', signal: timeout(30000), headers: headers({ 'Content-Type': blob.type || 'image/jpeg' }), body: blob,
      });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    },
    async insert(table, row) {
      const r = await fetch(base + table, {
        method: 'POST', signal: timeout(10000),
        headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify(row),
      });
      if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    },
  };

  // The page names its script with data-app on the db.js tag (default app.js)
  // The ?v= on db.js is passed on, so a new version reloads the page script too
  const v = (document.currentScript?.src || '').split('?')[1];
  const app = (document.currentScript?.dataset.app || 'app.js') + (v ? '?' + v : '');
  const start = () => { const s = document.createElement('script'); s.src = app; document.body.appendChild(s); };
  if (!on) return start();

  Promise.allSettled([
    DB.select('products?select=*&active=eq.true&order=sort.asc,id.asc'),
    DB.select('reviews?select=name,rating,bought,body,created_at&approved=eq.true&order=created_at.desc&limit=50'),
    DB.select('price_tiers?select=min_qty,type,price'),
  ]).then(([prod, rev, tiers]) => {
    // Bundle prices from the database (the ones that are charged), highest tier first
    if (tiers.status === 'fulfilled' && window.DEALS) {
      const by = {};
      tiers.value.forEach(t => { (by[t.min_qty] ??= { min: t.min_qty })[t.type] = +t.price; });
      window.DEALS.tiers = Object.values(by).sort((a, b) => b.min - a.min);
    }
    if (prod.status === 'fulfilled' && prod.value.length) {
      window.PRODUCTS = prod.value.map(({ active, sort, created_at, ...p }) => ({ ...p, id: 'db' + p.id, dbId: p.id, price: +p.price, img: p.img || undefined, images: (p.images || []).filter(Boolean) }));
    } else if (prod.status === 'rejected') console.warn('Supabase products unavailable, using products.js', prod.reason);
    if (rev.status === 'fulfilled') {
      window.REVIEWS = rev.value.map(r => ({ name: r.name, rating: r.rating, bought: r.bought, text: r.body, date: r.created_at.slice(0, 10) }));
    } else console.warn('Supabase reviews unavailable, using reviews.js', rev.reason);
  }).finally(start);
})();
