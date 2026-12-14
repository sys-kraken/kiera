// Divine Essentials storefront: brand catalog, bag with scent requests and order checkout
const { name: SHOP_NAME, currency: CUR, contact } = window.SHOP;
const P = window.PRODUCTS.map((p, i) => ({ id: 'p' + i, type: 'bottle', name: 'Any scent', ...p }));
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => CUR + n.toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tint = (c, pct = 16) => `color-mix(in srgb, ${c} ${pct}%, #f7f1ea)`;
const isSet = p => p.type === 'set';
const isNamed = p => !isSet(p) && !!p.img;
const label = p => isSet(p) || isNamed(p) ? `${p.brand} ${p.name}` : p.brand;

/* ---------- glass bottle illustrations ---------- */
let uid = 0;
const SHAPES = {
  tall:   { x: 24, y: 52, w: 52, h: 92, r: 5, cw: 30, ch: 30, t: 4 },
  square: { x: 16, y: 66, w: 68, h: 78, r: 10, cw: 34, ch: 26, t: 5 },
  round:  { x: 14, y: 64, w: 72, h: 80, r: 36, cw: 24, ch: 30, t: 4 },
  flask:  { x: 18, y: 58, w: 64, h: 86, r: 22, cw: 26, ch: 24, t: 4 },
  slim:   { x: 30, y: 40, w: 40, h: 104, r: 6, cw: 22, ch: 26, t: 4 },
  block:  { x: 20, y: 56, w: 60, h: 88, r: 3, cw: 30, ch: 28, t: 8 },
};
const CAPS = {
  black: ['#0d0d0d', '#3b3b3b', '#0a0a0a'], gold: ['#a8792e', '#f3dc9a', '#b8893a'],
  silver: ['#8d9297', '#f4f5f6', '#9ea3a8'], white: ['#dcd8d0', '#ffffff', '#e9e6e0'],
  wood: ['#5e3c24', '#9a6a44', '#5a3920'], clear: ['rgba(255,255,255,.55)', 'rgba(255,255,255,.95)', 'rgba(255,255,255,.55)'],
};
function bottleG(color, shape = 'tall', cap = 'black') {
  const n = ++uid, s = SHAPES[shape] || SHAPES.tall, c = CAPS[cap] || CAPS.black;
  const cx = s.x + s.w / 2, neckW = Math.max(10, s.cw * .5), neckY = s.y - 6, capY = neckY - s.ch;
  const lvl = s.y + s.h * .16, ry = shape === 'round' ? 38 : s.r;
  const defs = `
    <linearGradient id="sh${n}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".32" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
    <linearGradient id="lq${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".82"/><stop offset="1" stop-color="${color}"/></linearGradient>
    <linearGradient id="cp${n}" x1="0" x2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
    <clipPath id="cl${n}"><rect x="${s.x + s.t}" y="${s.y + s.t}" width="${s.w - s.t * 2}" height="${s.h - s.t * 2}" rx="${Math.max(2, s.r - s.t)}" ry="${Math.max(2, ry - s.t)}"/></clipPath>`;
  const body = `
    <rect x="${cx - neckW / 2}" y="${neckY}" width="${neckW}" height="8" fill="rgba(255,255,255,.7)" stroke="rgba(0,0,0,.08)"/>
    <rect x="${cx - s.cw / 2}" y="${capY}" width="${s.cw}" height="${s.ch}" rx="${cap === 'gold' && shape === 'round' ? s.cw / 2 : 3}" fill="url(#cp${n})" ${cap === 'clear' ? 'stroke="rgba(0,0,0,.12)"' : ''}/>
    <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" ry="${ry}" fill="rgba(255,255,255,.5)" stroke="rgba(255,255,255,.95)" stroke-width="1.2"/>
    <g clip-path="url(#cl${n})"><rect x="${s.x}" y="${lvl}" width="${s.w}" height="${s.h}" fill="url(#lq${n})"/><rect x="${s.x}" y="${lvl}" width="${s.w}" height="2" fill="#fff" opacity=".35"/></g>
    <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" ry="${ry}" fill="url(#sh${n})"/>
    <rect x="${s.x + s.w * .14}" y="${s.y + 8}" width="3" height="${s.h * .62}" rx="1.5" fill="#fff" opacity=".6"/>
    <rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" ry="${ry}" fill="none" stroke="rgba(0,0,0,.08)"/>`;
  return { defs, body };
}
function bottleSVG(color, shape, cap, cls = '') {
  const g = bottleG(color, shape, cap);
  return `<svg class="${cls}" viewBox="0 0 100 150" aria-hidden="true"><defs>${g.defs}</defs>${g.body}</svg>`;
}

/* ---------- card art: brand wordmark on a soft tint ---------- */
const TONES = ['#c9a06a', '#a3201f', '#4a6a95', '#e1b54a', '#7a4a2a', '#1c8f8a', '#e79aa8', '#5a2a3a', '#3a5a3a', '#8a4a22', '#263c7a', '#d88a6a'];
const toneOf = p => { let h = 0; for (const ch of p.brand) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return TONES[h % TONES.length]; };
const art = p => isNamed(p) ? `<img class="photo" src="images/${encodeURI(p.img)}.jpg" alt="${esc(p.brand + ' ' + p.name)}" loading="lazy">` : `<div class="mark${isSet(p) ? ' is-set' : ''}"><span class="mark-brand">${esc(p.brand)}</span>${isSet(p) ? `<span class="mark-sub">${esc(p.name)}</span>` : ''}</div>`;

/* ---------- hero shelf + prices ---------- */
// Hero shelf: five in-stock perfumes, the middle one larger
$('.shelf').innerHTML = ['delina-exclusif', 'bleu-de-chanel-edp', 'br540-edp', 'eros-parfum', 'lv-attrape-reves']
  .map((img, i) => { const p = P.find(x => x.img === img); return `<img class="photo${i === 2 ? ' big' : ''}" src="images/${img}.jpg" alt="${esc(p ? label(p) : '')}">`; }).join('');
const bottles = P.filter(p => !isSet(p)), sets = P.filter(isSet);
const mode = arr => { const c = {}; arr.forEach(p => c[p.price] = (c[p.price] || 0) + 1); return +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
$('#p-bottle').textContent = money(mode(bottles));
if (sets.length) $('#p-set').textContent = money(mode(sets));
else { // no sets listed right now: hide every link, filter and price that points to them
  document.querySelectorAll('[data-filter="set"], [data-f="set"]').forEach(el => el.remove());
  $('#p-set').parentElement.remove();
}
$('#p-count').textContent = new Set(P.map(p => p.brand)).size;

/* ---------- catalog ---------- */
const state = { f: 'all', q: '', sort: 'featured' };
function visible() {
  const q = state.q.trim().toLowerCase();
  let list = P.filter(p => state.f === 'all' || (state.f === 'set') === isSet(p));
  if (q) list = list.filter(p => [p.brand, p.name, p.size].join(' ').toLowerCase().includes(q));
  if (state.sort === 'brand') list = [...list].sort((a, b) => a.brand.localeCompare(b.brand) || (isSet(a) - isSet(b)));
  if (state.sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
  return list;
}
const inBag = id => Object.values(cart).some(l => l.id === id);
function renderGrid() {
  const list = visible();
  $('#grid').innerHTML = list.map(p => `
    <article class="card" data-id="${p.id}">
      <div class="art${isSet(p) ? ' set' : ''}" style="background:${tint(toneOf(p), isSet(p) ? 22 : 14)}" data-open>${art(p)}${isSet(p) ? '<span class="tag">Set</span>' : ''}</div>
      <div class="card-body">
        <span class="b">${isSet(p) || isNamed(p) ? esc(p.brand) : 'Full bottle'}</span>
        <h3 data-open>${esc(isSet(p) || isNamed(p) ? p.name : p.brand)}</h3>
        <span class="meta">${esc(p.size)} · ${isSet(p) ? 'Scents confirmed by Kiera' : isNamed(p) ? 'Full bottle' : 'Choose your scent'}</span>
        <div class="card-foot"><span class="price num">${money(p.price)}</span><button class="add${inBag(p.id) ? ' in' : ''}" data-open>${inBag(p.id) ? 'Add another' : 'Add to bag'}</button></div>
      </div>
    </article>`).join('');
  $('#result-count').textContent = `${list.length} ${list.length === 1 ? 'item' : 'items'}`;
  $('.empty').hidden = list.length > 0;
}
function setFilter(f) {
  state.f = f;
  $$('.chips button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
  renderGrid();
}
$$('.chips button').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.f)));
$$('[data-filter]').forEach(a => a.addEventListener('click', () => setFilter(a.dataset.filter)));
$('.search input').addEventListener('input', e => { state.q = e.target.value; renderGrid(); });
$('select').addEventListener('change', e => { state.sort = e.target.value; renderGrid(); });
$('#grid').addEventListener('click', e => {
  const card = e.target.closest('.card'); if (!card) return;
  if (e.target.closest('[data-open]')) openProduct(card.dataset.id);
});

/* ---------- product dialog: pick the scent, then add ---------- */
const pd = $('#pd');
function openProduct(id) {
  const p = byId[id];
  $('.pd-art', pd).style.background = tint(toneOf(p), 20);
  $('.pd-art', pd).innerHTML = art(p);
  $('.pd-brand', pd).textContent = isSet(p) || isNamed(p) ? p.brand : 'Full bottle';
  $('.pd-name', pd).textContent = isSet(p) || isNamed(p) ? p.name : p.brand;
  const facts = [['Size', p.size],
    ['How it works', isSet(p) ? 'Kiera confirms which scents are in the set before you pay' : isNamed(p) ? "Kiera confirms it's in stock before you pay" : "Tell Kiera which scent you want. She confirms it's in stock before you pay"]];
  $('.pd-facts', pd).innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const f = $('.pd-scent', pd), inp = $('input', f);
  $('.pd-scent-label', pd).textContent = isSet(p) ? 'Any scent preferences? (optional)' : `Which ${p.brand} scent?`;
  inp.placeholder = isSet(p) ? 'e.g. something fresh' : 'Type the perfume name';
  inp.required = !isSet(p) && !isNamed(p); inp.value = '';
  $('label', f).hidden = isNamed(p);
  $('.pd-price', pd).textContent = money(p.price);
  f.onsubmit = e => { e.preventDefault(); if (!f.reportValidity()) return; add(id, inp.value.trim()); pd.close(); };
  pd.showModal();
  if (!isNamed(p)) setTimeout(() => inp.focus(), 50);
}
$('.x', pd).addEventListener('click', () => pd.close());
pd.addEventListener('click', e => { if (e.target === pd) pd.close(); });

/* ---------- bag: one line per product + scent ---------- */
let cart = {};
try { cart = JSON.parse(localStorage.getItem('kc-bag-v2') || '{}'); } catch {}
for (const k in cart) if (!byId[cart[k]?.id]) delete cart[k];
const save = () => { try { localStorage.setItem('kc-bag-v2', JSON.stringify(cart)); } catch {} };
const count = () => Object.values(cart).reduce((a, l) => a + l.q, 0);
const total = () => Object.values(cart).reduce((a, l) => a + byId[l.id].price * l.q, 0);
function add(id, scent = '') {
  const key = id + '|' + scent.toLowerCase();
  cart[key] = cart[key] ? { ...cart[key], q: cart[key].q + 1 } : { id, scent, q: 1 };
  save(); refresh();
  toast(`${label(byId[id])}${scent && !isSet(byId[id]) && !isNamed(byId[id]) ? ' – ' + scent : ''} added to your bag`);
}
function setQty(key, q) { if (q <= 0) delete cart[key]; else cart[key].q = q; save(); refresh(); }
const lineName = l => { const p = byId[l.id]; return isSet(p) || isNamed(p) ? `${p.brand} ${p.name}` : `${p.brand} – ${l.scent}`; };
const initials = b => b.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]).join('').slice(0, 3);
function refresh() {
  const n = count();
  $('.cart-btn .count').textContent = n;
  $('.cart-btn').classList.toggle('has', n > 0);
  $('.total b').textContent = money(total());
  const keys = Object.keys(cart);
  $('.bag-list').innerHTML = keys.length ? keys.map(k => { const l = cart[k], p = byId[l.id]; return `
    <div class="line" data-key="${esc(k)}">
      <div class="thumb" style="background:${tint(toneOf(p), 30)}">${isNamed(p) ? art(p) : `<span>${esc(initials(p.brand))}</span>`}</div>
      <div><small>${esc(p.brand)}</small><b>${esc(isSet(p) || isNamed(p) ? p.name : l.scent)}</b><small>${esc(p.size)}${isSet(p) && l.scent ? ' · Preference: ' + esc(l.scent) : ''}</small>
        <div class="qty"><button data-q="-1" aria-label="One less">−</button><span class="num">${l.q}</span><button data-q="1" aria-label="One more">+</button></div></div>
      <span class="lp num">${money(p.price * l.q)}</span>
    </div>`; }).join('') : '<p class="bag-empty">Your bag is empty</p>';
  $('.go').disabled = !keys.length;
  $('.go').style.opacity = keys.length ? 1 : .5;
  renderGrid();
}
$('.bag-list').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const key = b.closest('.line').dataset.key; setQty(key, cart[key].q + +b.dataset.q);
});

const bag = $('#bag'), scrim = $('.scrim');
const step = s => {
  $('.bag-list').hidden = s !== 'list';
  $('.checkout').hidden = s !== 'form';
  $('.bag-foot').hidden = s === 'done';
  $('.done').hidden = s !== 'done';
  $('.back').hidden = s !== 'form';
  $('.go').textContent = s === 'form' ? 'Send order' : 'Checkout';
  $('.bag-head h3').textContent = s === 'list' ? 'Your bag' : s === 'form' ? 'Checkout' : 'Thank you';
  bag.dataset.step = s;
};
const openBag = () => { step('list'); bag.classList.add('open'); bag.setAttribute('aria-hidden', 'false'); scrim.hidden = false; };
const closeBag = () => { bag.classList.remove('open'); bag.setAttribute('aria-hidden', 'true'); scrim.hidden = true; };
$('.cart-btn').addEventListener('click', openBag);
$('.x', bag).addEventListener('click', closeBag);
scrim.addEventListener('click', closeBag);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && bag.classList.contains('open')) closeBag(); });
$('.back').addEventListener('click', () => step('list'));

$('.go').addEventListener('click', () => {
  if (bag.dataset.step === 'list') return step('form');
  const form = $('.checkout');
  if (!form.reportValidity()) return;
  const d = Object.fromEntries(new FormData(form));
  const lines = Object.values(cart).map(l => { const p = byId[l.id]; return `${l.q} × ${lineName(l)} (${p.size}) ${money(p.price * l.q)}${isSet(p) && l.scent ? `\n    Preference: ${l.scent}` : ''}`; });
  const text = [`New order for ${SHOP_NAME}`, '', ...lines, '', `Total: ${money(total())}`, '',
    `Name: ${d.Name}`, `Contact: ${d.Contact}`, d.Email ? `Email: ${d.Email}` : null, `Delivery address: ${d.Address}`,
    d.Note ? `Note: ${d.Note}` : null, 'Agreed to the delivery and refund policy: Yes'].filter(x => x != null).join('\n');
  $('.done .order-text').textContent = text;
  const acts = [];
  if (contact.email) acts.push(`<a class="btn btn-main" href="mailto:${contact.email}?subject=${encodeURIComponent('Order for ' + SHOP_NAME)}&body=${encodeURIComponent(text)}">Send by email</a>`);
  if (contact.instagram) acts.push(`<a class="btn ${acts.length ? 'btn-quiet' : 'btn-main'}" href="https://ig.me/m/${contact.instagram}" target="_blank" rel="noopener" data-copy>Copy and open Instagram</a>`);
  if (contact.phone) acts.push(`<a class="btn btn-quiet" href="sms:${contact.phone.replace(/[^+\d]/g, '')}?&body=${encodeURIComponent(text)}">Send by text</a>`);
  acts.push(`<button class="btn btn-quiet" data-copy>Copy order</button>`);
  acts.push(`<button class="btn btn-quiet" data-new>Start a new order</button>`);
  $('.done-actions').innerHTML = acts.join('');
  step('done');
});
$('.done-actions').addEventListener('click', e => {
  if (e.target.closest('[data-copy]')) { navigator.clipboard?.writeText($('.done .order-text').textContent); toast('Order copied'); }
  if (e.target.closest('[data-new]')) { cart = {}; save(); refresh(); $('.checkout').reset(); step('list'); closeBag(); }
});

/* ---------- customer photos ---------- */
const photos = window.CUSTOMER_PHOTOS || [];
if (photos.length) {
  $('#gallery').innerHTML = photos.map(ph => `<figure><img src="customers/${encodeURI(ph.file)}" alt="${esc(ph.caption || 'A customer with their bottle')}" loading="lazy">${ph.caption ? `<figcaption>${esc(ph.caption)}</figcaption>` : ''}</figure>`).join('');
  $('#gallery').hidden = false;
  $('#delivered').classList.add('has-photos');
}

/* ---------- reviews ---------- */
const reviews = window.REVIEWS || [];
const starStr = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
if (reviews.length) {
  const avg = reviews.reduce((a, r) => a + r.rating, 0) / reviews.length;
  $('#review-summary').textContent = `${avg.toFixed(1)} out of 5 from ${reviews.length} review${reviews.length > 1 ? 's' : ''}`;
  $('#review-list').innerHTML = reviews.map(r => `<article class="review">
    <p class="review-stars" aria-label="${r.rating} out of 5 stars">${starStr(r.rating)}</p>
    <p class="review-body">${esc(r.text)}</p>
    <p class="review-by"><b>${esc(r.name)}</b>${r.bought ? ` · ${esc(r.bought)}` : ''}</p>
  </article>`).join('');
} else {
  $('#review-list').innerHTML = '<p class="review-empty">No reviews yet. Bought from Kiera? Be the first to leave one.</p>';
}
$('#review-product').insertAdjacentHTML('beforeend', P.map(p => `<option>${esc(label(p))}</option>`).join(''));

const sendButtons = (text, subject) => {
  const acts = [];
  if (contact.email) acts.push(`<a class="btn btn-main" href="mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}">Send by email</a>`);
  if (contact.instagram) acts.push(`<a class="btn ${acts.length ? 'btn-quiet' : 'btn-main'}" href="https://ig.me/m/${contact.instagram}" target="_blank" rel="noopener" data-copy>Copy and open Instagram</a>`);
  if (contact.phone) acts.push(`<a class="btn btn-quiet" href="sms:${contact.phone.replace(/[^+\d]/g, '')}?&body=${encodeURIComponent(text)}">Send by text</a>`);
  acts.push(`<button type="button" class="btn btn-quiet" data-copy>Copy review</button>`);
  return acts.join('');
};
$('#review-form').addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const text = [`New review for ${SHOP_NAME}`, '', `Rating: ${starStr(+d.Rating)} (${d.Rating}/5)`, `Name: ${d.Name}`,
    d.Bought ? `Bought: ${d.Bought}` : null, '', d.Review].filter(x => x != null).join('\n');
  $('.review-text').textContent = text;
  $('.review-actions').innerHTML = sendButtons(text, 'Review for ' + SHOP_NAME);
  $('.review-sent').hidden = false;
  $('.review-sent').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('.review-actions').addEventListener('click', e => {
  if (e.target.closest('[data-copy]')) { navigator.clipboard?.writeText($('.review-text').textContent); toast('Review copied'); }
});

/* ---------- footer contact + toast ---------- */
const c = [];
if (contact.instagram) c.push(`<li><a href="https://instagram.com/${contact.instagram}" target="_blank" rel="noopener">Instagram @${esc(contact.instagram)}</a></li>`);
if (contact.email) c.push(`<li><a href="mailto:${contact.email}">${esc(contact.email)}</a></li>`);
if (contact.phone) c.push(`<li><a href="tel:${contact.phone.replace(/[^+\d]/g, '')}" class="num">${esc(contact.phone)}</a></li>`);
$('#contact').innerHTML = c.join('') || '<li class="muted">Order through the bag and Kiera will reach out</li>';
let tt; const toast = msg => { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1800); };

$$('.hero-text > *').forEach((el, i) => { el.classList.add('enter'); el.style.animationDelay = i * 60 + 'ms'; });
refresh();
