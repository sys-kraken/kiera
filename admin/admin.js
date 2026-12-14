// Divine Essentials admin: sign in with email + password, then manage orders, products, stock, reviews and reports.
// Access is enforced by Supabase row-level security (public.is_admin()), not by this page.
const cfg = window.SUPABASE || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: (+n % 1) ? 2 : 0, maximumFractionDigits: 2 });
const imgSrc = img => !img ? '' : /^https?:\/\//.test(img) ? img : `../images/${encodeURI(img)}.jpg`;
const fmtDate = d => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const LOW = 2;
// Every order is paid when placed. Kiera marks it delivered, cancelled or refunded.
const STATUSES = ['paid', 'delivered', 'cancelled', 'refunded'];
const OPEN = ['paid', 'new', 'confirmed', 'shipped']; // older statuses count as "to deliver"
const WINDOW_H = 24; // hours after delivery to report a problem
const windowEnd = o => o.delivered_at ? new Date(new Date(o.delivered_at).getTime() + WINDOW_H * 3600e3) : null;
const left = ms => { const m = Math.max(0, Math.round(ms / 60e3)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
// "Report window: 5h 12m left" / "closed" for a delivered order
function windowNote(o, short) {
  const end = windowEnd(o); if (!end) return '';
  const ms = end - Date.now();
  if (ms > 0) return `<span class="status window open">${short ? `${left(ms)} to report` : `Open · ${left(ms)} left`}</span>`;
  return `<span class="status window">${short ? 'Report window closed' : 'Closed'}</span>`;
}
const BUCKET = 'product-images';

let tt; const toast = msg => { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); };
const show = id => ['login', 'denied', 'app'].forEach(v => $('#' + v).hidden = v !== id);
const fail = (err, what) => { console.error(what, err); toast(`${what}: ${err.message || err}`); };

if (!cfg.url || !cfg.anonKey || !window.supabase) {
  show('login');
  $('#login-form').hidden = true;
  $('#login-note').hidden = false;
  $('#login-note').textContent = 'Supabase isn\'t set up. Fill in config.js first.';
  throw new Error('Supabase not configured');
}
const sb = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

/* ---------- sign in: email + password ---------- */
const here = location.origin + location.pathname;
const note = (msg, isErr) => { const n = $('#login-note'); n.hidden = !msg; n.textContent = msg || ''; n.classList.toggle('error', !!isErr); };
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = $('button', f); btn.disabled = true; note('');
  const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim().toLowerCase(), password: f.password.value });
  btn.disabled = false;
  if (error) note(/invalid/i.test(error.message) ? "Wrong email or password. No password yet? Use the link below to set one." : error.message, true);
});
$('#forgot').addEventListener('click', async () => {
  const email = $('#login-form').email.value.trim().toLowerCase();
  if (!email) { $('#login-form').email.focus(); return note('Type your email above first, then tap this again.', true); }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here });
  note(error ? error.message : `If ${email} is an admin account, a link to set your password is on its way. Open it on this device.`, !!error);
});
$('#sign-out').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

// Set or change the password (also opens after a "set your password" email link)
const pwDlg = $('#pw-dialog'), pwForm = $('#pw-form');
const openPw = () => { pwForm.reset(); $('#pw-error').hidden = true; pwDlg.showModal(); };
$('#set-pw').addEventListener('click', openPw);
$('#pw-cancel').addEventListener('click', () => pwDlg.close());
pwForm.addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#pw-error'); err.hidden = true;
  if (!pwForm.reportValidity()) return;
  if (pwForm.pw.value !== pwForm.pw2.value) { err.hidden = false; err.textContent = "The two passwords don't match"; return; }
  const btn = $('#pw-save'); btn.disabled = true;
  const { error } = await sb.auth.updateUser({ password: pwForm.pw.value });
  btn.disabled = false;
  if (error) { err.hidden = false; err.textContent = error.message; return; }
  pwDlg.close(); toast('Password saved');
});

let booted = false;
const onSession = async session => {
  $('.who').hidden = !session;
  if (!session) return show('login');
  $('.who-email').textContent = session.user.email;
  const { data: admin, error } = await sb.rpc('is_admin');
  if (error) return fail(error, 'Could not check admin access');
  if (!admin) { $('.denied-email').textContent = session.user.email; return show('denied'); }
  show('app');
  if (!booted) { booted = true; loadAll(); }
};
sb.auth.onAuthStateChange((evt, session) => setTimeout(() => { onSession(session); if (evt === 'PASSWORD_RECOVERY') openPw(); }, 0));

/* ---------- data ---------- */
let orders = [], products = [], reviews = [], reports = [];
async function loadAll() {
  const [o, p, r, rp] = await Promise.all([
    sb.from('orders').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('products').select('*').order('sort').order('id'),
    sb.from('reviews').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('reports').select('*').order('created_at', { ascending: false }).limit(500),
  ]);
  if (o.error) fail(o.error, 'Orders'); else orders = o.data;
  if (p.error) fail(p.error, 'Products'); else products = p.data;
  if (r.error) fail(r.error, 'Reviews'); else reviews = r.data;
  if (rp.error) fail(rp.error, 'Reports'); else reports = rp.data;
  renderAll();
}
$('#refresh').addEventListener('click', () => loadAll().then(() => toast('Up to date')));

function renderAll() { renderStats(); renderOrders(); renderProducts(); renderReviews(); renderReports(); }
function renderStats() {
  const live = products.filter(p => p.active);
  $('#s-new').textContent = orders.filter(o => OPEN.includes(o.status)).length;
  $('#s-sales').textContent = money(orders.filter(o => !['cancelled', 'refunded'].includes(o.status)).reduce((a, o) => a + +o.total, 0));
  $('#s-live').textContent = live.length;
  $('#s-low').textContent = live.filter(p => p.stock <= LOW).length;
  $('#s-rev').textContent = reviews.filter(r => !r.approved).length;
  $('#t-orders').textContent = orders.filter(o => OPEN.includes(o.status)).length || '';
  $('#t-delivered').textContent = orders.filter(o => o.status === 'delivered').length || '';
  $('#t-cancelled').textContent = orders.filter(o => ORDER_TAB(o.status) === 'cancelled').length || '';
  $('#t-products').textContent = products.length || '';
  $('#t-reviews').textContent = reviews.filter(r => !r.approved).length || '';
  const openRep = reports.filter(r => REPORT_OPEN.includes(r.status)).length;
  $('#s-rep').textContent = openRep; $('#t-reports').textContent = openRep || '';
}

/* ---------- tabs ---------- */
// To deliver, Delivered and Cancelled are three views of the same order list
$$('[data-tab]').forEach(b => b.addEventListener('click', () => {
  $$('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b));
  $$('.tab').forEach(t => t.hidden = t.id !== 'tab-' + b.dataset.tab);
  if (b.dataset.orders) { $('#order-filter').value = b.dataset.orders; renderOrders(); }
}));
const ORDER_TAB = s => s === 'delivered' ? 'delivered' : ['cancelled', 'refunded'].includes(s) ? 'cancelled' : 'open';

/* ---------- orders ---------- */
const orderRef = o => o.id.slice(0, 8).toUpperCase();
const phoneOf = s => { const d = String(s || '').replace(/[^\d+]/g, ''); return d.replace(/\D/g, '').length >= 7 ? d : null; };
// Orders from before the delivery fee have neither field: no fee line for those
const isPickup = o => o.fulfilment === 'pickup';
const feeLine = o => isPickup(o) ? ['Pickup', 'Free'] : +o.delivery_fee > 0 ? ['Delivery fee (8%)', money(o.delivery_fee)] : null;
const contactLinks = o => {
  const ph = phoneOf(o.contact), ig = /^@?[a-z0-9._]{2,30}$/i.test(o.contact.trim()) && !ph ? o.contact.trim().replace(/^@/, '') : null;
  const out = [];
  if (ph) out.push(`<a class="btn btn-quiet btn-sm" href="tel:${ph}">Call</a>`, `<a class="btn btn-quiet btn-sm" href="sms:${ph}">Text</a>`);
  if (ig) out.push(`<a class="btn btn-quiet btn-sm" href="https://ig.me/m/${encodeURIComponent(ig)}" target="_blank" rel="noopener">Instagram</a>`);
  if (o.email) out.push(`<a class="btn btn-quiet btn-sm" href="mailto:${esc(o.email)}?subject=${encodeURIComponent('Your Divine Essentials order #' + orderRef(o))}">Email</a>`);
  if (!isPickup(o)) out.push(`<a class="btn btn-quiet btn-sm" href="https://maps.google.com/?q=${encodeURIComponent(o.address)}" target="_blank" rel="noopener">Map</a>`);
  return `<div class="contact-links">${out.join('')}</div>`;
};
function renderOrders() {
  const f = $('#order-filter').value, q = $('#order-search').value.trim().toLowerCase().replace(/^#/, '');
  // An order number finds the order whatever its status
  const byRef = /^[0-9a-f]{4,8}$/.test(q) && orders.some(o => orderRef(o).toLowerCase().startsWith(q));
  const list = orders.filter(o => (byRef || ORDER_TAB(o.status) === f) &&
    (!q || [o.name, o.contact, o.email, o.address, orderRef(o)].join(' ').toLowerCase().includes(q)));
  $('#orders').innerHTML = list.length ? list.map(o => `
    <article class="order" data-id="${o.id}">
      <div>
        <span class="ref num">#${orderRef(o)} · ${fmtDate(o.created_at)}</span>
        <h3>${esc(o.name)}</h3>
        <p>${esc(o.contact)}${o.email ? ` · <a class="link" href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : ''}</p>
        <p>${isPickup(o) ? '<b>Pickup</b> · arrange a time' : esc(o.address)}</p>
        ${o.note ? `<p><i>“${esc(o.note)}”</i></p>` : ''}
        ${contactLinks(o)}
      </div>
      <ul>
        ${o.items.map(i => `<li><span>${i.qty} × ${esc(i.brand)} ${esc(i.name)}${i.scent ? ` <small class="muted">(${esc(i.scent)})</small>` : ''}</span><span class="num">${money(i.price * i.qty)}</span></li>`).join('')}
        ${feeLine(o) ? `<li><span>${feeLine(o)[0]}</span><span class="num">${feeLine(o)[1]}</span></li>` : ''}
        <li class="total"><span>Total</span><span class="num">${money(o.total)}</span></li>
      </ul>
      <div class="order-side">
        <span class="status ${o.status}">${o.status}</span>
        ${o.status === 'delivered' ? windowNote(o, true) : ''}
        <button class="btn btn-quiet btn-sm" data-view>View details</button>
        <button class="btn btn-quiet btn-sm btn-danger" data-del-order>Delete</button>
      </div>
    </article>`).join('') : `<p class="empty">${{ open: 'Nothing waiting to be delivered.', delivered: 'No delivered orders yet.', cancelled: 'No cancelled orders.' }[f] || 'No orders here.'}</p>`;
}
$('#order-search').addEventListener('input', renderOrders);
$('#orders').addEventListener('click', async e => {
  const card = e.target.closest('.order'); if (!card) return;
  // Click anywhere on the card (except its links and buttons) to see the full order
  if (e.target.closest('[data-view]') || !e.target.closest('a, button, select, input, textarea')) return openOrder(card.dataset.id);
  if (!e.target.closest('[data-del-order]')) return;
  const o = orders.find(x => x.id === card.dataset.id);
  if (!confirm(`Delete order #${orderRef(o)} from ${o.name}? This can't be undone.${OPEN.includes(o.status) ? ' Its bottles go back in stock.' : ''}`)) return;
  const { error } = await sb.from('orders').delete().eq('id', o.id);
  if (error) return fail(error, 'Order not deleted');
  toast('Order deleted'); loadAll();
});

/* ---------- products ---------- */
function renderProducts() {
  const q = $('#product-search').value.trim().toLowerCase();
  const list = products.filter(p => !q || `${p.brand} ${p.name}`.toLowerCase().includes(q));
  $('#products').innerHTML = list.length ? list.map(p => `
    <tr data-id="${p.id}" class="${p.active ? '' : 'off'}">
      <td class="c-thumb"><div class="thumb">${p.img ? `<img src="${esc(imgSrc(p.img))}" alt="">` : ''}</div></td>
      <td class="p-name"><b>${esc(p.name)}</b><small>${esc(p.brand)}<span class="m-only"> · ${esc(p.size)} · ${money(p.price)}</span></small></td>
      <td class="c-size">${esc(p.size)}</td>
      <td class="c-price num">${money(p.price)}</td>
      <td class="c-stock"><span class="m-only m-label">Stock</span><div class="stock ${p.stock === 0 ? 'out' : p.stock <= LOW ? 'low' : ''}">
        <button data-step="-1" aria-label="One less">−</button><input type="number" inputmode="numeric" min="0" value="${p.stock}" data-stock aria-label="Stock"><button data-step="1" aria-label="One more">+</button>
      </div></td>
      <td class="c-live"><label class="check"><input type="checkbox" data-active ${p.active ? 'checked' : ''}> ${p.active ? 'Live' : 'Hidden'}</label></td>
    </tr>`).join('') : '<tr><td colspan="6" class="muted" style="padding:30px;text-align:center">No products yet. Add one.</td></tr>';
}
$('#product-search').addEventListener('input', renderProducts);
const patchProduct = async (id, values, msg) => {
  const { error } = await sb.from('products').update(values).eq('id', id);
  if (error) { fail(error, 'Not saved'); return renderProducts(); }
  Object.assign(products.find(p => p.id === id), values);
  renderStats(); renderProducts(); if (msg) toast(msg);
};
$('#products').addEventListener('click', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return;
  const p = products.find(x => x.id === +tr.dataset.id);
  const stepBtn = e.target.closest('[data-step]');
  if (stepBtn) return patchProduct(p.id, { stock: Math.max(0, p.stock + +stepBtn.dataset.step) }, null);
  // Click a row (not its stock or live controls) to edit the product
  if (!e.target.closest('.c-stock, .c-live, button, input, label')) openProduct(p);
});
$('#products').addEventListener('change', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return;
  const id = +tr.dataset.id;
  if (e.target.matches('[data-stock]')) patchProduct(id, { stock: Math.max(0, Math.floor(+e.target.value || 0)) }, 'Stock saved');
  if (e.target.matches('[data-active]')) patchProduct(id, { active: e.target.checked }, e.target.checked ? 'Now in the shop' : 'Hidden from the shop');
});
async function deleteProduct(p) {
  if (!confirm(`Delete ${p.brand} ${p.name}? This can't be undone. To take it off the shop for now, untick "In shop" instead.`)) return;
  const { error } = await sb.from('products').delete().eq('id', p.id);
  if (error) return fail(error, 'Not deleted');
  const paths = photosOf(p).map(storagePath).filter(Boolean); if (paths.length) sb.storage.from(BUCKET).remove(paths);
  products = products.filter(x => x.id !== p.id); renderStats(); renderProducts(); toast('Product deleted');
  if (dlg.open) dlg.close();
}
const storagePath = img => { const m = /\/storage\/v1\/object\/public\/product-images\/(.+)$/.exec(img || ''); return m ? decodeURIComponent(m[1]) : null; };

/* ---------- add / edit product ---------- */
const dlg = $('#product-dialog'), pf = $('#product-form');
// Photos: the first is the main one (cards, bag, receipts); the rest show in the shop's product window.
const MAX_SHOTS = 8;
const photosOf = p => [p?.img, ...(p?.images || [])].filter(Boolean);
let editing = null, shots = []; // { img: stored value } or { file, url } for a new photo
const shotSrc = s => s.url || imgSrc(s.img);
function renderShots() {
  $('.pf-preview').innerHTML = shots.length ? `<img src="${esc(shotSrc(shots[0]))}" alt="">` : '<span class="muted">No photo</span>';
  $('.pf-thumbs').innerHTML = shots.map((s, i) => `
    <figure class="${i ? '' : 'main'}">
      <button type="button" class="pf-shot" data-main="${i}" aria-label="${i ? `Make photo ${i + 1} the main photo` : 'Main photo'}"><img src="${esc(shotSrc(s))}" alt=""></button>
      ${i ? '' : '<span class="pf-main">Main</span>'}
      <button type="button" class="pf-rm" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button>
    </figure>`).join('');
  $('.pf-thumbs').hidden = shots.length < 2;
  $('.pf-add-label').textContent = shots.length ? 'Add more photos' : 'Add photos';
  $('.pf-add').hidden = shots.length >= MAX_SHOTS;
}
$('.pf-thumbs').addEventListener('click', e => {
  const rm = e.target.closest('[data-rm]'), mk = e.target.closest('[data-main]');
  if (rm) { const [s] = shots.splice(+rm.dataset.rm, 1); if (s.url) URL.revokeObjectURL(s.url); }
  else if (mk && +mk.dataset.main) shots.unshift(...shots.splice(+mk.dataset.main, 1));
  else return;
  renderShots();
});
function openProduct(p) {
  editing = p || null; pf.reset(); $('#pf-error').hidden = true;
  shots = photosOf(p).map(img => ({ img }));
  $('.pf-title').textContent = p ? 'Edit product' : 'Add product';
  const v = p || { brand: '', name: '', size: '3.4 oz / 100 ml', type: 'bottle', price: 75, stock: 1, active: true };
  ['brand', 'name', 'size', 'type', 'price', 'stock'].forEach(k => pf[k].value = v[k] ?? '');
  pf.active.checked = !!v.active;
  renderShots();
  $('#pf-delete').hidden = !p;
  dlg.showModal();
}
$('#add-product').addEventListener('click', () => openProduct(null));
$('#pf-cancel').addEventListener('click', () => dlg.close());
$('#pf-delete').addEventListener('click', () => editing && deleteProduct(editing));
// Phone photos are big: shrink to 1200px JPEG in the browser before uploading.
const shrink = f => new Promise((resolve, reject) => {
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob(b => b ? resolve(new File([b], 'photo.jpg', { type: 'image/jpeg' })) : reject(new Error('Could not read that photo')), 'image/jpeg', .86);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That photo type can't be used. Try a JPG or PNG")); };
  img.src = url;
});
pf.file.addEventListener('change', async () => {
  const picked = [...pf.file.files];
  if (picked.length > MAX_SHOTS - shots.length) toast(`Up to ${MAX_SHOTS} photos per product`);
  for (const f of picked.slice(0, MAX_SHOTS - shots.length)) {
    try { const file = await shrink(f); shots.push({ file, url: URL.createObjectURL(file) }); }
    catch (x) { toast(x.message); }
  }
  pf.file.value = ''; renderShots();
});
pf.addEventListener('submit', async e => {
  e.preventDefault();
  if (!pf.reportValidity()) return;
  const btn = $('#pf-save'); btn.disabled = true; btn.textContent = 'Saving…';
  const err = $('#pf-error'); err.hidden = true;
  try {
    const row = { brand: pf.brand.value.trim(), name: pf.name.value.trim(), size: pf.size.value.trim(), type: pf.type.value,
      price: +pf.price.value, stock: Math.max(0, Math.floor(+pf.stock.value)), active: pf.active.checked };
    if (!editing) row.sort = Math.max(0, ...products.map(x => x.sort)) + 10; // new products go last in the shop
    // Only send stock when it was changed here, so an order placed meanwhile isn't overwritten
    if (editing && row.stock === editing.stock) delete row.stock;
    // Upload new photos (keeping their place in the list), then save the list
    const slug = `${row.brand}-${row.name}`.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    for (const [i, s] of shots.entries()) {
      if (s.img) continue;
      btn.textContent = `Uploading photo ${i + 1}…`;
      const path = `${Date.now()}-${i}-${slug}.jpg`;
      const up = await sb.storage.from(BUCKET).upload(path, s.file, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (up.error) throw up.error;
      s.img = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }
    const before = photosOf(editing), after = shots.map(s => s.img);
    if (!editing || before.join('\n') !== after.join('\n')) { row.img = after[0] || null; row.images = after.slice(1); }
    btn.textContent = 'Saving…';
    const res = editing ? await sb.from('products').update(row).eq('id', editing.id) : await sb.from('products').insert(row);
    if (res.error) throw res.error;
    // Photos taken out of the list are deleted from storage (built-in photos in images/ are left alone)
    const gone = before.filter(x => !after.includes(x)).map(storagePath).filter(Boolean);
    if (gone.length) sb.storage.from(BUCKET).remove(gone);
    dlg.close(); toast(editing ? 'Product saved' : 'Product added'); await loadAll();
  } catch (x) { err.hidden = false; err.textContent = x.message || String(x); }
  finally { btn.disabled = false; btn.textContent = 'Save'; }
});

/* ---------- reviews ---------- */
const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
function renderReviews() {
  $('#reviews').innerHTML = reviews.length ? reviews.map(r => `
    <article class="review" data-id="${r.id}">
      <div>
        <span class="stars" aria-label="${r.rating} out of 5">${stars(r.rating)}</span>
        <p><b>${esc(r.name)}</b>${r.bought ? ` · ${esc(r.bought)}` : ''} · <span class="muted">${fmtDate(r.created_at)}</span></p>
        <p>${esc(r.body)}</p>
      </div>
      <div class="actions">
        <span class="status ${r.approved ? 'delivered' : 'new'}">${r.approved ? 'On the site' : 'Waiting'}</span>
        <button class="btn btn-sm ${r.approved ? 'btn-quiet' : 'btn-main'}" data-approve>${r.approved ? 'Hide' : 'Approve'}</button>
        <button class="btn btn-quiet btn-sm btn-danger" data-del-review>Delete</button>
      </div>
    </article>`).join('') : '<p class="empty">No reviews yet.</p>';
}
$('#reviews').addEventListener('click', async e => {
  const card = e.target.closest('.review'); if (!card) return;
  const r = reviews.find(x => x.id === +card.dataset.id);
  if (e.target.closest('[data-approve]')) {
    const { error } = await sb.from('reviews').update({ approved: !r.approved }).eq('id', r.id);
    if (error) return fail(error, 'Not saved');
    r.approved = !r.approved; renderStats(); renderReviews(); toast(r.approved ? 'Review is on the site' : 'Review hidden');
  }
  if (e.target.closest('[data-del-review]')) {
    if (!confirm(`Delete the review from ${r.name}? This can't be undone.`)) return;
    const { error } = await sb.from('reviews').delete().eq('id', r.id);
    if (error) return fail(error, 'Not deleted');
    reviews = reviews.filter(x => x.id !== r.id); renderStats(); renderReviews(); toast('Review deleted');
  }
});

/* ---------- reports (damaged, broken, lost) ---------- */
const REPORT_STATUSES = ['new', 'reviewing', 'resolved', 'refunded', 'declined'];
const REPORT_OPEN = ['new', 'reviewing'];
const ISSUES = { damaged: 'Box or bottle damaged', broken: 'Bottle broken or leaking', lost: 'Shows delivered, never arrived', wrong: 'Wrong bottle', missing: 'Something missing', other: 'Something else' };
const photoUrls = {}; // path -> signed URL (private bucket)
const orderOf = r => orders.find(x => orderRef(x) === r.order_ref.replace(/^#/, '').toUpperCase().slice(0, 8));
const deliveredOf = r => orderOf(r)?.delivered_at || r.delivered_at; // Kiera's tracking time wins over the customer's
const hoursAfter = r => (new Date(r.created_at) - new Date(deliveredOf(r))) / 3600e3;
const timing = r => {
  const h = hoursAfter(r);
  const txt = h < 1 ? 'under an hour' : h < 48 ? `${Math.round(h)} hours` : `${Math.round(h / 24)} days`;
  return h <= WINDOW_H ? `<span class="status delivered">Within 24 hours</span> <span class="muted">reported ${txt} after delivery</span>`
    : `<span class="status new">Late</span> <span class="muted">reported ${txt} after delivery</span>`;
};
async function signPhotos() {
  const need = reports.flatMap(r => r.photos).filter(p => !photoUrls[p]);
  if (!need.length) return;
  const { data, error } = await sb.storage.from('report-photos').createSignedUrls(need, 3600);
  if (error) return fail(error, 'Report photos');
  data.forEach(d => { if (d.signedUrl) photoUrls[d.path] = d.signedUrl; });
  renderReports(true);
}
function renderReports(signed) {
  const f = $('#report-filter').value, q = $('#report-search').value.trim().toLowerCase().replace(/^#/, '');
  const list = reports.filter(r => (f === 'all' || (f === 'open' ? REPORT_OPEN.includes(r.status) : r.status === f)) &&
    (!q || [r.name, r.email, r.phone, r.order_ref].join(' ').toLowerCase().includes(q)));
  $('#reports').innerHTML = list.length ? list.map(r => {
    const o = orders.find(x => orderRef(x) === r.order_ref.replace(/^#/, '').toUpperCase().slice(0, 8));
    const ph = phoneOf(r.phone);
    return `
    <article class="order report" data-id="${r.id}">
      <div>
        <span class="ref num">Order #${esc(r.order_ref)} · reported ${fmtDate(r.created_at)}</span>
        <h3>${esc(ISSUES[r.issue] || r.issue)}</h3>
        <p><b>${esc(r.name)}</b> · <a class="link" href="mailto:${esc(r.email)}?subject=${encodeURIComponent('Your Divine Essentials report, order #' + r.order_ref)}">${esc(r.email)}</a>${r.phone ? ` · ${esc(r.phone)}` : ''}</p>
        <p>Delivered ${fmtDate(deliveredOf(r))}${orderOf(r)?.delivered_at ? ' <span class="muted">(your tracking time)</span>' : ' <span class="muted">(customer says)</span>'}</p>
        <p class="timing">${timing(r)}</p>
        <div class="contact-links">
          <a class="btn btn-quiet btn-sm" href="mailto:${esc(r.email)}?subject=${encodeURIComponent('Your Divine Essentials report, order #' + r.order_ref)}">Email</a>
          ${ph ? `<a class="btn btn-quiet btn-sm" href="tel:${ph}">Call</a><a class="btn btn-quiet btn-sm" href="sms:${ph}">Text</a>` : ''}
          ${o ? `<button class="btn btn-quiet btn-sm" data-goto-order="${orderRef(o)}">View order</button>` : ''}
        </div>
      </div>
      <div>
        <p class="report-body">${esc(r.details)}</p>
        ${o ? `<p class="muted">Matches order from ${esc(o.name)} · ${money(o.total)} · ${esc(o.status)}</p>` : `<p class="muted">No order found with that number</p>`}
        ${r.photos.length ? `<div class="report-photos">${r.photos.map(p => photoUrls[p]
          ? `<a href="${esc(photoUrls[p])}" target="_blank" rel="noopener"><img src="${esc(photoUrls[p])}" alt="Customer photo"></a>`
          : '<span class="ph"></span>').join('')}</div>` : '<p class="muted">No photos</p>'}
        <label class="report-note">Note to self<textarea rows="2" data-note placeholder="What you decided, refund sent, etc.">${esc(r.admin_note || '')}</textarea></label>
      </div>
      <div class="order-side">
        <span class="status ${r.status === 'new' ? 'new' : ['resolved', 'refunded'].includes(r.status) ? 'delivered' : r.status === 'declined' ? 'cancelled' : ''}">${r.status}</span>
        <select data-rstatus aria-label="Report status">${REPORT_STATUSES.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <button class="btn btn-quiet btn-sm btn-danger" data-del-report>Delete</button>
      </div>
    </article>`; }).join('') : '<p class="empty">No reports here.</p>';
  if (!signed) signPhotos();
}
$('#report-filter').addEventListener('change', () => renderReports());
$('#report-search').addEventListener('input', () => renderReports());
$('#reports').addEventListener('change', async e => {
  const card = e.target.closest('.report'); if (!card) return;
  const r = reports.find(x => x.id === card.dataset.id);
  const values = e.target.matches('[data-rstatus]') ? { status: e.target.value } : e.target.matches('[data-note]') ? { admin_note: e.target.value.trim() || null } : null;
  if (!values) return;
  const { error } = await sb.from('reports').update(values).eq('id', r.id);
  if (error) { fail(error, 'Not saved'); return renderReports(true); }
  Object.assign(r, values); renderStats(); renderReports(true); toast(values.status ? `Marked ${values.status}` : 'Note saved');
});
$('#reports').addEventListener('click', async e => {
  const go = e.target.closest('[data-goto-order]');
  if (go) {
    const o = orders.find(x => orderRef(x) === go.dataset.gotoOrder.toUpperCase());
    $('#order-search').value = go.dataset.gotoOrder;
    return $(`[data-orders="${o ? ORDER_TAB(o.status) : 'open'}"]`).click();
  }
  if (!e.target.closest('[data-del-report]')) return;
  const r = reports.find(x => x.id === e.target.closest('.report').dataset.id);
  if (!confirm(`Delete the report from ${r.name} for order #${r.order_ref}? Its photos are deleted too. This can't be undone.`)) return;
  const { error } = await sb.from('reports').delete().eq('id', r.id);
  if (error) return fail(error, 'Not deleted');
  if (r.photos.length) sb.storage.from('report-photos').remove(r.photos);
  reports = reports.filter(x => x.id !== r.id); renderStats(); renderReports(true); toast('Report deleted');
});

/* ---------- order details ---------- */
const od = $('#order-dialog');
const fmtLong = d => new Date(d).toLocaleString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const toLocalInput = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const timeline = o => [
  ['Ordered and paid', o.paid_at || o.created_at],
  ['Delivered', o.delivered_at],
  o.cancelled_at && ['Cancelled', o.cancelled_at],
  o.refunded_at && ['Refunded', o.refunded_at],
].filter(Boolean);
const orderText = o => [`Order #${orderRef(o)} · ${fmtLong(o.created_at)} · ${o.status}`,
  ...timeline(o).filter(t => t[1]).map(([k, d]) => `${k}: ${fmtLong(d)}`), '',
  ...o.items.map(i => `${i.qty} × ${i.brand} ${i.name}${i.size ? ` (${i.size})` : ''}${i.scent ? ` – ${i.scent}` : ''}  ${money(i.price * i.qty)}`),
  feeLine(o) ? `${feeLine(o)[0]}: ${feeLine(o)[1]}` : null, `Total: ${money(o.total)}`, '', `Name: ${o.name}`, `Phone: ${o.contact}`, o.email ? `Email: ${o.email}` : null,
  isPickup(o) ? 'Pickup (arrange a time and place)' : `Deliver to: ${o.address}`, o.note ? `Note: ${o.note}` : null].filter(x => x != null).join('\n');
function openOrder(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  const ph = phoneOf(o.contact), rel = reports.filter(r => r.order_ref.replace(/^#/, '').toUpperCase().slice(0, 8) === orderRef(o));
  const productOf = i => products.find(p => p.id === i.product_id);
  $('#order-detail').dataset.id = o.id;
  $('#order-detail').innerHTML = `
    <header class="od-head">
      <div>
        <span class="ref num">${fmtLong(o.created_at)}</span>
        <h2>Order #${orderRef(o)} <span class="status ${o.status}">${o.status}</span></h2>
      </div>
      <button class="od-x" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </header>
    <div class="od-body">
      <section class="od-status">
        <span class="od-actions">
          ${OPEN.includes(o.status) ? '<button class="btn btn-ok btn-sm" data-od-deliver>Mark as delivered</button>' : ''}
          ${STATUSES.includes(o.status) && o.status !== 'paid' ? '<button class="link" data-od-set="paid">Undo, back to paid</button>' : ''}
        </span>
      </section>
      <form class="od-deliver" hidden>
        <label>When did tracking show it delivered?
          <input type="datetime-local" name="at" required></label>
        <div><button class="btn btn-main btn-sm">Save delivered</button> <button type="button" class="btn btn-quiet btn-sm" data-od-deliver-cancel>Cancel</button></div>
      </form>
      <section>
        <h3>Timeline</h3>
        <ol class="od-timeline">${timeline(o).map(([k, d]) => `
          <li class="${d ? 'done' : ''}"><span>${k}</span><span class="num">${d ? fmtLong(d) : 'Not yet'}</span>${k === 'Delivered' && d && o.status === 'delivered' ? '<button class="link" data-od-deliver>Change</button>' : ''}</li>`).join('')}
        </ol>
      </section>
      <section class="od-window">
        <h3>24-hour report window</h3>
        ${o.delivered_at ? `<p>${windowNote(o)} ${Date.now() < windowEnd(o) ? 'Closes' : 'Closed'} ${fmtLong(windowEnd(o))}. ${Date.now() < windowEnd(o) ? 'The customer can still report damage or loss.' : 'No refund for problems reported after this.'}</p>`
          : `<p class="muted">${['cancelled', 'refunded'].includes(o.status) ? 'Not delivered.' : 'Starts when you mark the order delivered.'}</p>`}
      </section>
      <div class="od-cols">
        <section>
          <h3>Customer</h3>
          <p><b>${esc(o.name)}</b></p>
          <p>${ph ? `<a class="link" href="tel:${ph}">${esc(o.contact)}</a>` : esc(o.contact)}</p>
          ${o.email ? `<p><a class="link" href="mailto:${esc(o.email)}">${esc(o.email)}</a></p>` : ''}
        </section>
        <section>
          <h3>${isPickup(o) ? 'Pickup' : 'Deliver to'}</h3>
          <p>${isPickup(o) ? 'Customer picks up. Contact them to arrange a time and place.' : esc(o.address)}</p>
          <p class="muted">${o.agreed ? 'Agreed to the delivery and refund policy' : 'Did not tick the policy box'}</p>
        </section>
      </div>
      ${contactLinks(o)}
      ${o.note ? `<section class="od-note"><h3>Customer note</h3><p>${esc(o.note)}</p></section>` : ''}
      <section>
        <h3>Items</h3>
        <ul class="od-items">${o.items.map((i, n) => { const p = productOf(i); return `
          <li data-od-item="${n}" tabindex="0" role="button" aria-label="See ${esc(i.brand)} ${esc(i.name)}">
            <span class="thumb">${p?.img ? `<img src="${esc(imgSrc(p.img))}" alt="">` : ''}</span>
            <span class="od-name"><small>${esc(i.brand)}</small><b>${esc(i.name)}</b><small>${esc(i.size || p?.size || '')}${i.scent ? ` · ${esc(i.scent)}` : ''}${p ? ` · ${p.stock} left in stock` : ''}</small></span>
            <span class="num od-qty">${i.qty} × ${money(i.price)}</span>
            <b class="num">${money(i.price * i.qty)}</b>
          </li>`; }).join('')}
        </ul>
        ${feeLine(o) ? `<div class="od-fee"><span>${feeLine(o)[0]}</span><span class="num">${feeLine(o)[1]}</span></div>` : ''}
        <div class="od-total"><span>Total</span><b class="num">${money(o.total)}</b></div>
      </section>
      ${rel.length ? `<section><h3>Reports for this order</h3>${rel.map(r => `<p class="od-rep"><span class="status ${r.status === 'new' ? 'new' : ''}">${r.status}</span> ${esc(ISSUES[r.issue] || r.issue)} · ${fmtDate(r.created_at)}</p><p class="od-rep-time">${timing(r)}</p>`).join('')}
        <button class="btn btn-quiet btn-sm" data-od-reports>Open in Reports</button></section>` : ''}
    </div>
    <footer class="od-foot">
      ${OPEN.includes(o.status) ? '<button class="btn btn-quiet btn-sm btn-danger" data-od-set="cancelled">Cancel order</button>' : ''}
      <span class="od-spacer"></span>
      <button class="btn btn-quiet" data-od-copy>Copy details</button>
      <button class="btn btn-main" data-close>Done</button>
    </footer>`;
  if (!od.open) od.showModal();
}
/* product details inside the order dialog */
function openOrderItem(o, n) {
  const i = o.items[n], p = products.find(x => x.id === i.product_id);
  const sold = orders.filter(x => !['cancelled', 'refunded'].includes(x.status))
    .flatMap(x => x.items).filter(x => x.product_id === i.product_id).reduce((a, x) => a + x.qty, 0);
  const row = (k, v) => v === '' || v == null ? '' : `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('#order-detail').innerHTML = `
    <header class="od-head">
      <div>
        <button class="link od-back" data-od-back>← Order #${orderRef(o)}</button>
        <h2>${esc(i.name)}</h2>
      </div>
      <button class="od-x" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </header>
    <div class="od-body">
      <div class="pv">
        <div class="pv-img">${p?.img ? `<img src="${esc(imgSrc(p.img))}" alt="">` : ''}</div>
        <dl class="pv-facts">
          ${row('Brand', esc(i.brand))}
          ${row('Type', p ? ({ set: 'Gift set', headphones: 'Headphones' }[p.type] || 'Full bottle') : '')}
          ${row('Size', esc(i.size || p?.size || ''))}
          ${i.scent ? row('Scent chosen', esc(i.scent)) : ''}
          ${row('In this order', `${i.qty} × ${money(i.price)} = <b>${money(i.price * i.qty)}</b>`)}
          ${p ? row('Price now', money(p.price) + (+p.price !== +i.price ? ' <span class="muted">(changed since this order)</span>' : '')) : ''}
          ${p ? row('In stock', `<span class="stock-note ${p.stock === 0 ? 'out' : p.stock <= LOW ? 'low' : ''}">${p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>`) : ''}
          ${p ? row('On the shop', p.active ? 'Live' : 'Hidden') : ''}
          ${row('Sold so far', `${sold} ${sold === 1 ? 'bottle' : 'bottles'}`)}
        </dl>
      </div>
      ${p ? '' : '<p class="muted">This product has since been deleted from the shop.</p>'}
    </div>
    <footer class="od-foot">
      <button class="btn btn-quiet" data-od-back>Back to order</button>
      <span class="od-spacer"></span>
      ${p ? `<button class="btn btn-main" data-od-edit="${p.id}">Edit product</button>` : ''}
    </footer>`;
  $('.od-body', od).scrollTop = 0;
}
od.addEventListener('keydown', e => {
  const li = e.target.closest('[data-od-item]');
  if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); li.click(); }
});
od.addEventListener('click', async e => {
  if (e.target === od || e.target.closest('[data-close]')) return od.close();
  const o = orders.find(x => x.id === $('#order-detail').dataset.id); if (!o) return;
  const item = e.target.closest('[data-od-item]');
  if (item) return openOrderItem(o, +item.dataset.odItem);
  if (e.target.closest('[data-od-back]')) return openOrder(o.id);
  const ed = e.target.closest('[data-od-edit]');
  if (ed) { od.close(); return openProduct(products.find(p => String(p.id) === ed.dataset.odEdit)); }
  const dv = $('.od-deliver', od);
  if (e.target.closest('[data-od-deliver]')) { dv.hidden = false; dv.at.value = toLocalInput(o.delivered_at || Date.now()); dv.at.max = toLocalInput(Date.now()); return dv.at.focus(); }
  if (e.target.closest('[data-od-deliver-cancel]')) { dv.hidden = true; return; }
  const set = e.target.closest('[data-od-set]')?.dataset.odSet;
  if (set) {
    const ask = { cancelled: `Cancel order #${orderRef(o)}? Its bottles go back in stock.`, refunded: `Mark order #${orderRef(o)} refunded?${o.status === 'paid' ? ' Its bottles go back in stock.' : ''}`,
      paid: `Move order #${orderRef(o)} back to paid? This clears its delivered, cancelled and refunded dates.` }[set];
    if (!confirm(ask)) return;
    return saveStatus(o.id, { status: set });
  }
  if (e.target.closest('[data-od-copy]')) { navigator.clipboard?.writeText(orderText(o)); return toast('Order copied'); }
  if (e.target.closest('[data-od-reports]')) {
    od.close(); $('#report-filter').value = 'all'; $('#report-search').value = orderRef(o); renderReports(); return $('[data-tab="reports"]').click();
  }
  if (e.target.closest('[data-od-delete]')) {
    if (!confirm(`Delete order #${orderRef(o)} from ${o.name}? This can't be undone.${OPEN.includes(o.status) ? ' Its bottles go back in stock.' : ''}`)) return;
    const { error } = await sb.from('orders').delete().eq('id', o.id);
    if (error) return fail(error, 'Order not deleted');
    od.close(); toast('Order deleted'); loadAll();
  }
});
od.addEventListener('submit', e => {
  if (!e.target.matches('.od-deliver')) return;
  e.preventDefault();
  const at = new Date(e.target.at.value);
  if (isNaN(at) || at > Date.now()) return toast("Delivered time can't be in the future");
  saveStatus($('#order-detail').dataset.id, { status: 'delivered', delivered_at: at.toISOString() });
});
async function saveStatus(id, change) {
  const before = orders.find(x => x.id === id)?.status;
  const { error } = await sb.from('orders').update(change).eq('id', id);
  if (error) { fail(error, 'Not saved'); return openOrder(id); }
  const s = change.status;
  toast(s === 'paid' ? 'Back to paid' : ['cancelled', 'refunded'].includes(s) && !['cancelled', 'refunded'].includes(before) ? `Marked ${s}. Bottles are back in stock` : `Marked ${s}`);
  await loadAll(); openOrder(id);
}
