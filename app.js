// Kiera Collection storefront: catalog, bottle illustrations, bag and order checkout
const { name: SHOP_NAME, currency: CUR, contact } = window.SHOP;
const P = window.PRODUCTS.map((p, i) => ({ id: 'p' + i, type: 'single', ...p }));
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = n => CUR + n.toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tint = (c, pct = 16) => `color-mix(in srgb, ${c} ${pct}%, #f7f1ea)`;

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
function bottleSVG(p, cls = '') {
  const [color, shape, cap] = p.look;
  const g = bottleG(color, shape, cap);
  return `<svg class="${cls}" viewBox="0 0 100 150" role="img" aria-label="${esc(p.brand + ' ' + p.name)}"><defs>${g.defs}</defs>${g.body}</svg>`;
}
function setSVG(p) {
  const minis = p.items.map((c, i) => { const g = bottleG(c, 'square', i % 2 ? 'gold' : 'black'); return { g, i }; });
  return `<svg viewBox="0 0 200 150" role="img" aria-label="${esc(p.brand + ' ' + p.name)}"><defs>${minis.map(m => m.g.defs).join('')}</defs>
    <rect x="6" y="44" width="188" height="96" rx="10" fill="#fffaf5" stroke="rgba(36,25,26,.1)"/>
    <rect x="14" y="52" width="172" height="80" rx="6" fill="rgba(36,25,26,.04)"/>
    ${minis.map(({ g, i }) => `<g transform="translate(${20 + i * 42} 14) scale(.42)">${g.body}</g>`).join('')}
  </svg>`;
}
const photo = (f, alt, cls = '') => `<img class="photo ${cls}" src="images/${f}.jpg" alt="${esc(alt)}" loading="lazy" decoding="async">`;
function setPhotos(p) {
  const n = p.imgs.length;
  return `<div class="set-photos n${n}">${p.imgs.map(f => photo(f, p.brand + ' ' + p.name)).join('')}</div>`;
}
const art = p => p.type === 'set'
  ? (p.imgs?.length ? setPhotos(p) : setSVG(p))
  : (p.img ? photo(p.img, p.brand + ' ' + p.name) : bottleSVG(p));
const lookColor = p => p.type === 'set' ? p.items[0] : p.look[0];

/* ---------- hero shelf + prices ---------- */
const pick = names => names.map(n => P.find(p => p.name === n)).filter(Boolean);
$('.shelf').innerHTML = pick(['Delina', 'Aventus', 'Greenwich Village', "J'adore Eau de Parfum", 'Baccarat Rouge 540 Extrait'])
  .map((p, i) => p.img ? photo(p.img, p.brand + ' ' + p.name, i === 2 ? 'big' : '') : bottleSVG(p, i === 2 ? 'big' : '')).join('');
const singles = P.filter(p => p.type === 'single'), sets = P.filter(p => p.type === 'set');
const mode = arr => { const c = {}; arr.forEach(p => c[p.price] = (c[p.price] || 0) + 1); return +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
$('#p-bottle').textContent = money(mode(singles));
$('#p-set').textContent = money(mode(sets));
$('#p-count').textContent = P.length;

/* ---------- catalog ---------- */
const state = { f: 'all', q: '', sort: 'featured' };
function visible() {
  const q = state.q.trim().toLowerCase();
  let list = P.filter(p => state.f === 'all' ? true : state.f === 'set' ? p.type === 'set' : p.type === 'single' && p.for === state.f);
  if (q) list = list.filter(p => [p.brand, p.name, p.family, p.size].join(' ').toLowerCase().includes(q));
  if (state.sort === 'brand') list = [...list].sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));
  if (state.sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
  return list;
}
const forLabel = { her: 'For her', him: 'For him', unisex: 'Unisex' };
function renderGrid() {
  const list = visible();
  $('#grid').innerHTML = list.map(p => `
    <article class="card" data-id="${p.id}">
      <div class="art${p.type === 'set' ? ' set' : ''}" style="background:${tint(lookColor(p))}" data-open>${art(p)}${p.type === 'set' ? '<span class="tag">Set of 4</span>' : ''}</div>
      <div class="card-body">
        <span class="b">${esc(p.brand)}</span>
        <h3 data-open>${esc(p.name)}</h3>
        <span class="meta">${esc(p.size)} · ${p.type === 'set' ? 'Gift set' : forLabel[p.for]}</span>
        <div class="card-foot"><span class="price num">${money(p.price)}</span><button class="add${cart[p.id] ? ' in' : ''}" data-add>${cart[p.id] ? 'In bag' : 'Add to bag'}</button></div>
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
  if (e.target.closest('[data-add]')) add(card.dataset.id);
  else if (e.target.closest('[data-open]')) openProduct(card.dataset.id);
});

/* ---------- product dialog ---------- */
const pd = $('#pd');
function openProduct(id) {
  const p = byId[id];
  $('.pd-art', pd).className = 'pd-art' + (p.type === 'set' ? ' set' : '');
  $('.pd-art', pd).style.background = tint(lookColor(p), 20);
  $('.pd-art', pd).innerHTML = art(p);
  $('.pd-brand', pd).textContent = p.brand;
  $('.pd-name', pd).textContent = p.name;
  const facts = [['Size', p.size], [p.type === 'set' ? 'Includes' : 'Scent', p.family], ['For', p.type === 'set' ? 'Gift set' : forLabel[p.for]]];
  $('.pd-facts', pd).innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  $('.pd-price', pd).textContent = money(p.price);
  $('.pd-add', pd).onclick = () => { add(id); pd.close(); };
  pd.showModal();
}
$('.x', pd).addEventListener('click', () => pd.close());
pd.addEventListener('click', e => { if (e.target === pd) pd.close(); });

/* ---------- bag ---------- */
let cart = JSON.parse(localStorage.getItem('kc-bag') || '{}');
for (const id in cart) if (!byId[id]) delete cart[id];
const save = () => localStorage.setItem('kc-bag', JSON.stringify(cart));
const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
const total = () => Object.entries(cart).reduce((a, [id, q]) => a + byId[id].price * q, 0);
function add(id) {
  cart[id] = (cart[id] || 0) + 1; save(); refresh();
  toast(`${byId[id].name} added to your bag`);
}
function setQty(id, q) { if (q <= 0) delete cart[id]; else cart[id] = q; save(); refresh(); }
function refresh() {
  const n = count();
  $('.cart-btn .count').textContent = n;
  $('.cart-btn').classList.toggle('has', n > 0);
  $('.total b').textContent = money(total());
  const ids = Object.keys(cart);
  $('.bag-list').innerHTML = ids.length ? ids.map(id => { const p = byId[id]; return `
    <div class="line" data-id="${id}">
      <div class="thumb${p.type === 'set' ? ' set' : ''}" style="background:${tint(lookColor(p))}">${art(p)}</div>
      <div><small>${esc(p.brand)}</small><b>${esc(p.name)}</b><small>${esc(p.size)}</small>
        <div class="qty"><button data-q="-1" aria-label="One less">−</button><span class="num">${cart[id]}</span><button data-q="1" aria-label="One more">+</button></div></div>
      <span class="lp num">${money(p.price * cart[id])}</span>
    </div>`; }).join('') : '<p class="bag-empty">Your bag is empty</p>';
  $('.go').disabled = !ids.length;
  $('.go').style.opacity = ids.length ? 1 : .5;
  renderGrid();
}
$('.bag-list').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const id = b.closest('.line').dataset.id; setQty(id, cart[id] + +b.dataset.q);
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
$$('input[name=Delivery]').forEach(r => r.addEventListener('change', () => { $('.addr').hidden = r.value !== 'Delivery' || !r.checked; $('.addr textarea').required = !$('.addr').hidden; }));

$('.go').addEventListener('click', () => {
  if (bag.dataset.step === 'list') return step('form');
  const form = $('.checkout');
  if (!form.reportValidity()) return;
  const d = Object.fromEntries(new FormData(form));
  const lines = Object.entries(cart).map(([id, q]) => { const p = byId[id]; return `${q} × ${p.brand} ${p.name} (${p.size}) ${money(p.price * q)}`; });
  const text = [`New order for ${SHOP_NAME}`, '', ...lines, '', `Total: ${money(total())}`, '',
    `Name: ${d.Name}`, `Contact: ${d.Contact}`, d.Email ? `Email: ${d.Email}` : null, `Pickup or delivery: ${d.Delivery}`,
    d.Delivery === 'Delivery' && d.Address ? `Address: ${d.Address}` : null, d.Note ? `Note: ${d.Note}` : null].filter(x => x != null).join('\n');
  $('.order-text').textContent = text;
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
  if (e.target.closest('[data-copy]')) { navigator.clipboard?.writeText($('.order-text').textContent); toast('Order copied'); }
  if (e.target.closest('[data-new]')) { cart = {}; save(); refresh(); $('.checkout').reset(); step('list'); closeBag(); }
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
