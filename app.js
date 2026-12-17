// Divine Essentials storefront: catalog, product dialog and bag. Checkout is checkout.html
const { name: SHOP_NAME, currency: CUR, contact } = window.SHOP;
const P = window.PRODUCTS.map((p, i) => ({ id: 'p' + i, type: 'bottle', name: 'Any scent', ...p }));
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => CUR + n.toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BLUSH = '#fbe5eb';
const tint = (c, pct = 16) => `color-mix(in srgb, ${c} ${pct}%, #fdf0f3)`;
const isSet = p => p.type === 'set';
const isNamed = p => !isSet(p) && !!p.img;
const isGear = p => p.type === 'headphones';
// What a product is, under its name on the card
const kindOf = p => isSet(p) ? 'Gift set' : isGear(p) ? 'Headphones' : isNamed(p) ? 'Full bottle' : 'Choose your scent';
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
const imgSrc = img => /^https?:\/\//.test(img) ? img : `images/${encodeURI(img)}.jpg`;
const soldOut = p => p.stock === 0;
// Live stock from Supabase; products.js has no counts, so nothing shows there
const stockNote = p => p.stock == null ? '' : p.stock === 0 ? 'Sold out' : p.stock <= 2 ? `Only ${p.stock} left` : `${p.stock} in stock`;
const stockTag = p => { const t = stockNote(p); return t ? `<span class="stock${p.stock <= 2 ? ' low' : ''}">${t}</span>` : ''; };
const inStock = (id, want) => { const p = byId[id]; return p.stock == null || want <= p.stock; };
const art = p => p.img ? `<img class="photo" src="${esc(imgSrc(p.img))}" alt="${esc(p.brand + ' ' + p.name)}" loading="lazy">` : `<div class="mark${isSet(p) ? ' is-set' : ''}"><span class="mark-brand">${esc(p.brand)}</span>${isSet(p) ? `<span class="mark-sub">${esc(p.name)}</span>` : ''}</div>`;

/* ---------- hero shelf + prices ---------- */
// Hero shelf: four in-stock perfumes (the middle one larger) and, when they're in the shop, a pair of headphones
const shelf = ['delina-exclusif', 'bleu-de-chanel-edp', 'br540-edp', 'eros-parfum'];
if (P.some(isGear)) shelf.push('hero-airpods');
$('.shelf').innerHTML = shelf
  .map((img, i) => { const p = P.find(x => x.img === img); return `<img class="photo${i === 2 ? ' big' : ''}${img === 'hero-airpods' ? ' gear' : ''}" src="images/${img}.jpg?v=2" alt="${img === 'hero-airpods' ? 'AirPods Max headphones' : esc(p ? label(p) : '')}">`; }).join('');
const bottles = P.filter(p => p.type === 'bottle'), sets = P.filter(isSet), gear = P.filter(isGear);
// Headphones and sets filters only when there are some in the shop
if (!gear.length) document.querySelectorAll('[data-f="headphones"], [data-filter="headphones"]').forEach(el => el.remove());
if (!sets.length) document.querySelectorAll('[data-filter="set"], [data-f="set"]').forEach(el => el.remove());
const mode = arr => { const c = {}; arr.forEach(p => c[p.price] = (c[p.price] || 0) + 1); return +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };

// Bundle deal in the hero: the normal price, then the 5+ and 10+ item prices for each kind of item
const DEALS = window.DEALS || { tiers: [], unit: p => p.price, at: p => p.price, nudge: () => '' };
(() => {
  const el = $('#deal'), up = [...DEALS.tiers].reverse();
  const kinds = [['bottle', 'Full bottles', bottles], ['set', 'Gift sets', sets], ['headphones', 'AirPods Max', gear]]
    .filter(([, , arr]) => arr.length).map(([type, name, arr]) => ({ type, name, price: mode(arr) }));
  if (!up.length || !kinds.length) return el.remove();
  const b = kinds.find(k => k.type === 'bottle') || kinds[0];
  const [t1, t2] = up;
  el.innerHTML = `
    <p class="deal-tag">Bundle deal</p>
    <p class="deal-head">Get ${t1.min} items, pay <b>${money(DEALS.at(b, t1))}</b> ${b.type === 'bottle' ? 'a bottle' : 'each'}.${t2 ? ` Get ${t2.min}, pay <b>${money(DEALS.at(b, t2))}</b>.` : ''}</p>
    <table class="deal-table">
      <thead><tr><th scope="col"><span class="sr">Item</span></th><th scope="col">1–${t1.min - 1} items</th>${up.map(t => `<th scope="col">${t.min}+ items</th>`).join('')}</tr></thead>
      <tbody>${kinds.map(k => `<tr><th scope="row">${k.name}</th><td class="num">${money(k.price)}</td>${up.map(t => `<td class="num">${money(DEALS.at(k, t))}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    <p class="deal-note">Mix and match anything. The price drops on every item in your bag.</p>`;
})();

/* ---------- catalog ---------- */
const state = { f: 'all', q: '', sort: 'featured' };
function visible() {
  const q = state.q.trim().toLowerCase();
  let list = P.filter(p => state.f === 'all' || p.type === state.f);
  if (q) list = list.filter(p => [p.brand, p.name, p.size].join(' ').toLowerCase().includes(q));
  if (state.sort === 'brand') list = [...list].sort((a, b) => a.brand.localeCompare(b.brand) || (isSet(a) - isSet(b)));
  if (state.sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
  return list;
}
const inBag = id => Object.values(cart).some(l => l.id === id);
// Bundle deal reminder: "$55 with 5+ items · $45 with 10+". Product prices stay the normal price;
// the lower price is applied in the bag and at checkout.
const bulkHint = p => [...DEALS.tiers].reverse().filter(t => DEALS.at(p, t) < p.price)
  .map((t, i) => `${money(DEALS.at(p, t))} with ${t.min}+${i ? '' : ' items'}`).join(' · ');
const dealLine = (p, n) => {
  const h = bulkHint(p); if (!h) return '';
  return `${h}, any mix. Applied in your bag.`;
};
function renderGrid() {
  const list = visible();
  $('#grid').innerHTML = list.map(p => `
    <article class="card" data-id="${p.id}">
      <div class="art${isSet(p) ? ' set' : ''}" style="background:${p.img ? BLUSH : tint(toneOf(p), isSet(p) ? 22 : 14)}" data-open>${art(p)}${isSet(p) ? '<span class="tag">Set</span>' : ''}</div>
      <div class="card-body">
        <span class="b">${isSet(p) || isNamed(p) ? esc(p.brand) : 'Full bottle'}</span>
        <h3 data-open>${esc(isSet(p) || isNamed(p) ? p.name : p.brand)}</h3>
        <span class="meta">${[p.size, kindOf(p)].filter((x, i, a) => x && a.indexOf(x) === i).map(esc).join(' · ')}</span>
        ${stockTag(p)}
        ${bulkHint(p) ? `<span class="bulk">${bulkHint(p)}</span>` : ''}
        <div class="card-foot"><span class="price num">${money(p.price)}</span>${soldOut(p) ? '<button class="add" disabled>Sold out</button>' : `<button class="add${inBag(p.id) ? ' in' : ''}" data-open>${inBag(p.id) ? 'Add another' : 'Add to bag'}</button>`}</div>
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
  $('.pd-art', pd).style.background = p.img ? BLUSH : tint(toneOf(p), 20);
  // More than one photo: a swipeable gallery with thumbnails
  const pics = p.img ? [p.img, ...(p.images || [])] : [];
  $('.pd-art', pd).innerHTML = pics.length > 1 ? `
    <div class="pd-track">${pics.map((src, i) => `<div class="pd-slide"><img class="photo" src="${esc(imgSrc(src))}" alt="${esc(label(p))}, photo ${i + 1} of ${pics.length}"${i ? ' loading="lazy"' : ''}></div>`).join('')}</div>
    <div class="pd-thumbs">${pics.map((src, i) => `<button type="button" data-pic="${i}" aria-label="Photo ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${esc(imgSrc(src))}" alt=""></button>`).join('')}</div>`
    : art(p);
  $('.pd-brand', pd).textContent = isSet(p) || isNamed(p) ? p.brand : 'Full bottle';
  $('.pd-name', pd).textContent = isSet(p) || isNamed(p) ? p.name : p.brand;
  const hint = dealLine(p, count());
  const facts = [['Size', p.size], ...(p.stock != null ? [['Availability', stockNote(p)]] : []), ...(hint ? [['Bundle deal', hint]] : [])];
  $('.pd-facts', pd).innerHTML = facts.map(([k, v]) => `<div${k === 'Bundle deal' ? ' class="pd-bulk"' : ''}><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const f = $('.pd-scent', pd), inp = $('input', f);
  $('.pd-scent-label', pd).textContent = isSet(p) ? 'Any scent preferences? (optional)' : `Which ${p.brand} scent?`;
  inp.placeholder = isSet(p) ? 'e.g. something fresh' : 'Type the perfume name';
  inp.required = !isSet(p) && !isNamed(p); inp.value = '';
  $('label', f).hidden = !!p.img;
  $('.pd-price', pd).textContent = money(p.price);
  $('.pd-add', pd).disabled = soldOut(p); $('.pd-add', pd).textContent = soldOut(p) ? 'Sold out' : 'Add to bag';
  f.onsubmit = e => { e.preventDefault(); if (!f.reportValidity()) return; add(id, inp.value.trim()); pd.close(); };
  pd.showModal();
  if (!p.img) setTimeout(() => inp.focus(), 50);
}
$('.x', pd).addEventListener('click', () => pd.close());
// Gallery: thumbnails and arrow keys move the photo strip; swiping updates the thumbnails
const showPic = i => { const t = $('.pd-track', pd); if (t) t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' }); };
pd.addEventListener('click', e => { const b = e.target.closest('[data-pic]'); if (b) showPic(+b.dataset.pic); });
pd.addEventListener('keydown', e => {
  const t = $('.pd-track', pd); if (!t || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.matches('input')) return;
  const n = t.children.length, i = Math.round(t.scrollLeft / t.clientWidth);
  showPic((i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n);
});
pd.addEventListener('scroll', e => {
  if (!e.target.matches?.('.pd-track')) return;
  const i = Math.round(e.target.scrollLeft / e.target.clientWidth);
  $$('[data-pic]', pd).forEach(b => b.toggleAttribute('aria-current', +b.dataset.pic === i));
}, true);
pd.addEventListener('click', e => { if (e.target === pd) pd.close(); });

/* ---------- bag: one line per product + scent ---------- */
let cart = {};
try { cart = JSON.parse(localStorage.getItem('kc-bag-v2') || '{}'); } catch {}
for (const k in cart) if (!byId[cart[k]?.id] || soldOut(byId[cart[k].id])) delete cart[k];
const save = () => { try { localStorage.setItem('kc-bag-v2', JSON.stringify(cart)); } catch {} };
const count = () => Object.values(cart).reduce((a, l) => a + l.q, 0);
const unitNow = id => DEALS.unit(byId[id], count());
const total = () => Object.values(cart).reduce((a, l) => a + unitNow(l.id) * l.q, 0);
const listTotal = () => Object.values(cart).reduce((a, l) => a + byId[l.id].price * l.q, 0);
const qtyOf = id => Object.values(cart).filter(l => l.id === id).reduce((a, l) => a + l.q, 0);
function add(id, scent = '') {
  if (!inStock(id, qtyOf(id) + 1)) return toast(soldOut(byId[id]) ? 'Sold out' : `Only ${byId[id].stock} left`);
  const key = id + '|' + scent.toLowerCase();
  cart[key] = cart[key] ? { ...cart[key], q: cart[key].q + 1 } : { id, scent, q: 1 };
  save(); refresh();
  toast(`${label(byId[id])}${scent && !isSet(byId[id]) && !isNamed(byId[id]) ? ' – ' + scent : ''} added to your bag`);
}
function setQty(key, q) { if (q > cart[key].q && !inStock(cart[key].id, qtyOf(cart[key].id) + 1)) return toast(`Only ${byId[cart[key].id].stock} left`); if (q <= 0) delete cart[key]; else cart[key].q = q; save(); refresh(); }
const initials = b => b.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]).join('').slice(0, 3);
function refresh() {
  const n = count();
  $('.cart-btn .count').textContent = n;
  $('.cart-btn').classList.toggle('has', n > 0);
  $('.total b').textContent = money(total());
  $('.nudge').innerHTML = DEALS.nudge(n, listTotal() - total(), money);
  const keys = Object.keys(cart);
  $('.bag-list').innerHTML = keys.length ? keys.map(k => { const l = cart[k], p = byId[l.id]; return `
    <div class="line" data-key="${esc(k)}">
      <div class="thumb" style="background:${p.img ? BLUSH : tint(toneOf(p), 30)}">${p.img ? art(p) : `<span>${esc(initials(p.brand))}</span>`}</div>
      <div><small>${esc(p.brand)}</small><b>${esc(isSet(p) || isNamed(p) ? p.name : l.scent)}</b><small>${esc(p.size)}${isSet(p) && l.scent ? ' · Preference: ' + esc(l.scent) : ''}</small>
        <div class="qty"><button data-q="-1" aria-label="One less">−</button><span class="num">${l.q}</span><button data-q="1" aria-label="One more">+</button></div></div>
      <span class="lp num">${unitNow(l.id) < p.price ? `<s class="was">${money(p.price * l.q)}</s>` : ''}${money(unitNow(l.id) * l.q)}</span>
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
const openBag = () => { bag.classList.add('open'); bag.setAttribute('aria-hidden', 'false'); scrim.hidden = false; };
const closeBag = () => { bag.classList.remove('open'); bag.setAttribute('aria-hidden', 'true'); scrim.hidden = true; };
$('.cart-btn').addEventListener('click', openBag);
$('.x', bag).addEventListener('click', closeBag);
scrim.addEventListener('click', closeBag);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && bag.classList.contains('open')) closeBag(); });
// Checkout lives on its own page; the bag is shared through localStorage
$('.go').addEventListener('click', () => { if (count()) location.href = 'checkout.html'; });
const show = new URLSearchParams(location.search).get('show');
if (['bottle', 'set', 'headphones'].includes(show) && $(`.chips [data-f="${show}"]`)) setFilter(show);
if (location.hash === '#bag') { history.replaceState(null, '', location.pathname); setTimeout(openBag, 0); }

const DB = window.DB || { on: false };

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
  $('#review-list').innerHTML = '<p class="review-empty">No reviews yet. Be the first to leave one.</p>';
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
$('#review-form').addEventListener('submit', async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  if (DB.on) {
    const btn = $('button.btn-main', e.target); btn.disabled = true;
    try {
      await DB.insert('reviews', { name: d.Name, rating: +d.Rating, bought: d.Bought || null, body: d.Review });
      e.target.reset();
      $('.review-sent p').innerHTML = "<b>Thank you!</b> Your review is in. It will show up here once Kiera has read it.";
      $('.review-text').hidden = true; $('.review-actions').innerHTML = '';
      $('.review-sent').hidden = false;
      return;
    } catch (err) { console.error('Review not saved', err); toast("Couldn't send your review online. Send it below instead"); }
    finally { btn.disabled = false; }
  }
  $('.review-text').hidden = false;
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

/* ---------- toast ---------- */
let tt; const toast = msg => { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1800); };

$$('.hero-text > *').forEach((el, i) => { el.classList.add('enter'); el.style.animationDelay = i * 60 + 'ms'; });
refresh();
