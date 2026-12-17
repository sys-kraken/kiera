// Divine Essentials checkout page. Reads the bag the shop saved in localStorage,
// saves the order to Supabase (prices and stock are checked again in the database),
// and takes payment with PayPal, card or Apple Pay through the "paypal" edge function.
const { name: SHOP_NAME, currency: CUR } = window.SHOP;
const P = window.PRODUCTS.map((p, i) => ({ id: 'p' + i, type: 'bottle', name: 'Any scent', ...p }));
const byId = Object.fromEntries(P.map(p => [p.id, p]));
const $ = (s, el = document) => el.querySelector(s);
const money = n => CUR + (+n).toLocaleString('en-US', Number.isInteger(+n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FEE_RATE = 0.08; // delivery fee, also set in the database (price_order)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const imgSrc = img => /^https?:\/\//.test(img) ? img : `images/${encodeURI(img)}.jpg`;
const named = p => p.type === 'set' || !!p.img;
const lineName = l => { const p = byId[l.id]; return named(p) ? `${p.brand} ${p.name}` : `${p.brand} – ${l.scent}`; };
const DB = window.DB || { on: false };
const BAG_KEY = 'kc-bag-v2';
// Pay online once config.js has a PayPal client ID and the shop runs from Supabase
const PAY = { on: !!(window.PAYPAL?.clientId && DB.on && P.some(p => p.dbId)) };

let cart = {}, orderId = null;
try { cart = JSON.parse(localStorage.getItem(BAG_KEY) || '{}'); } catch {}
for (const k in cart) if (!byId[cart[k]?.id] || byId[cart[k].id].stock === 0) delete cart[k];
const save = () => { try { localStorage.setItem(BAG_KEY, JSON.stringify(cart)); } catch {} };
// Bundle prices: every item is priced for the bag's total number of items (deals.js; the database charges the same)
const DEALS = window.DEALS || { tiers: [], unit: p => p.price, nudge: () => '' };
const itemCount = () => Object.values(cart).reduce((a, l) => a + l.q, 0);
const unitOf = id => DEALS.unit(byId[id], itemCount());
const subtotal = () => Object.values(cart).reduce((a, l) => a + unitOf(l.id) * l.q, 0);
const listSubtotal = () => Object.values(cart).reduce((a, l) => a + byId[l.id].price * l.q, 0);
const saved = () => listSubtotal() - subtotal();
const fee = () => Math.round(subtotal() * FEE_RATE * 100) / 100;
const total = () => subtotal() + fee();
const qtyOf = id => Object.values(cart).filter(l => l.id === id).reduce((a, l) => a + l.q, 0);

let tt; const toast = msg => { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); };

function render() {
  const keys = Object.keys(cart);
  $('.co-empty').hidden = keys.length > 0;
  $('.co-grid').hidden = !keys.length;
  $('.co-lines').innerHTML = keys.map(k => { const l = cart[k], p = byId[l.id]; return `
    <div class="co-line" data-key="${esc(k)}">
      <div class="co-thumb">${p.img ? `<img src="${esc(imgSrc(p.img))}" alt="">` : ''}</div>
      <div class="co-info">
        <small>${esc(p.brand)}</small>
        <b>${esc(named(p) ? p.name : l.scent)}</b>
        <small>${esc(p.size)}${p.stock != null && p.stock <= 2 ? ` · Only ${p.stock} left` : ''}</small>
        <div class="qty"><button type="button" data-q="-1" aria-label="One less">−</button><span class="num">${l.q}</span><button type="button" data-q="1" aria-label="One more">+</button></div>
      </div>
      <span class="co-lp num">${unitOf(l.id) < p.price ? `<s class="was">${money(p.price * l.q)}</s>` : ''}${money(unitOf(l.id) * l.q)}</span>
    </div>`; }).join('');
  $('#co-sub').textContent = money(subtotal());
  $('.co-nudge').innerHTML = DEALS.nudge(itemCount(), saved(), money);
  $('#co-fee').textContent = money(fee());
  $('#co-total').textContent = money(total());
  $('.co-submit').textContent = `Place order · ${money(total())}`;
}

$('.co-lines').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const key = b.closest('.co-line').dataset.key, l = cart[key], p = byId[l.id], up = +b.dataset.q > 0;
  if (up && p.stock != null && qtyOf(l.id) + 1 > p.stock) return toast(`Only ${p.stock} left`);
  l.q += +b.dataset.q; if (l.q <= 0) delete cart[key];
  save(); render();
});

const form = $('#co-form');

const showError = msg => { const el = $('.co-error'); el.textContent = msg; el.hidden = !msg; if (msg) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };

// The checkout form must be filled in and the policy ticked before any payment starts
function formReady() {
  showError('');
  if (!Object.keys(cart).length) { render(); return false; }
  if (form.checkValidity()) return true;
  form.classList.add('tried');
  const bad = form.querySelector(':invalid'); bad?.focus();
  showError(bad?.type === 'checkbox' ? 'Please agree to the delivery and refund policy' : 'Please fill in the highlighted fields');
  return false;
}
const details = () => {
  const d = Object.fromEntries(new FormData(form));
  d.address = [d.street, d.unit, `${d.city}, ${d.state} ${d.zip}`].filter(Boolean).join(', ');
  return d;
};
const bagItems = () => Object.values(cart).map(l => ({ product_id: byId[l.id].dbId, qty: l.q, scent: l.scent || '' }));

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (PAY.on) return; // the PayPal / card / Apple Pay buttons take the order instead
  if (!formReady()) return;
  const d = details(), address = d.address;
  const lines = Object.values(cart);
  const btn = $('.co-submit'); btn.disabled = true; btn.textContent = 'Placing order…';

  let ref = null;
  if (DB.on && lines.every(l => byId[l.id].dbId)) {
    // Same id on a retry: if the first try did arrive, the database answers 409 instead of making a second order
    const id = orderId ??= crypto.randomUUID ? crypto.randomUUID() : null;
    try {
      await DB.insert('orders', { ...(id && { id }), name: d.name, contact: d.phone, email: d.email, address,
        note: d.note || null, agreed: true, total: total(),
        items: lines.map(l => ({ product_id: byId[l.id].dbId, qty: l.q, scent: l.scent || '' })) });
      ref = id ? id.slice(0, 8).toUpperCase() : 'SENT';
    } catch (err) {
      if (id && /^409\b/.test(err.message || '')) ref = id.slice(0, 8).toUpperCase(); else {
      console.error('Order not saved', err);
      btn.disabled = false; render();
      const m = /Only \d+ left of [^"}]+|is not available/.exec(err.message || '');
      return showError(m ? (m[0].startsWith('Only') ? `${m[0]}. Please lower the quantity and try again.` : 'An item in your bag just sold out. Please remove it and try again.')
        : "Your order couldn't be placed. Check your connection and try again.");
      }
    }
  }

  finishOrder(d, lines, ref);
});

// Show the receipt for a placed order (ref is null when it couldn't be sent)
function finishOrder(d, lines, ref) {
  const when = new Date();
  R = {
    ref: ref && ref !== 'SENT' ? ref : null, sent: !!ref, date: when.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(),
    address: [d.street, d.unit].filter(Boolean).join(', '),
    cityLine: `${d.city}, ${d.state} ${d.zip}`, note: d.note?.trim() || '',
    subtotal: subtotal(), saved: saved(), fee: fee(), total: total(),
    lines: lines.map(l => { const p = byId[l.id]; return { brand: p.brand, name: named(p) ? p.name : l.scent, size: p.size, set: p.type === 'set', img: p.img, qty: l.q, price: unitOf(l.id) }; }),
  };
  R.text = [`Order for ${SHOP_NAME}`, R.ref ? `Order #${R.ref}` : null, R.date, '',
    ...R.lines.map(l => `${l.qty} × ${l.brand} ${l.name} (${l.size}) ${money(l.price * l.qty)}`), '',
    `Subtotal: ${money(R.subtotal)}`, R.saved > 0 ? `Bundle savings: ${money(R.saved)} (included)` : null, `Delivery fee (8%): ${money(R.fee)}`, `Total: ${money(R.total)}`, '',
    `Name: ${R.name}`, `Email: ${R.email}`, `Phone: ${R.phone}`,
    `Deliver to: ${R.address}, ${R.cityLine}`, R.note ? `Note: ${R.note}` : null].filter(x => x != null).join('\n');
  showReceipt();
  window.scrollTo({ top: 0 });
  if (ref) { cart = {}; save(); }
}

/* ---------- receipt: on screen, and as a PDF download ---------- */
let R = null;
function showReceipt() {
  $('.co-done-name').textContent = R.name.split(' ')[0];
  $('.co-done-text').textContent = R.sent
    ? `Your order${R.ref ? ` #${R.ref}` : ''} is in. Thank you! Your receipt is below.`
    : "Online ordering is offline right now. Copy your order and send it to Kiera.";
  $('#rc-ref').textContent = R.ref ? '#' + R.ref : '—';
  $('#rc-date').textContent = R.date;
  $('#rc-status').textContent = R.sent ? 'Paid' : 'Not sent';
  $('#rc-bill').innerHTML = [R.name, R.email, R.phone].map(esc).join('<br>');
  $('#rc-ship').innerHTML = [R.name, R.address, R.cityLine].map(esc).join('<br>');
  $('#rc-lines').innerHTML = R.lines.map(l => `<tr>
    <td><div class="rc-item">${l.img ? `<span class="rc-thumb"><img src="${esc(imgSrc(l.img))}" alt=""></span>` : ''}<div><small>${esc(l.brand)}</small><b>${esc(l.name)}</b><small>${esc(l.size)}${l.set && l.size !== 'Gift set' ? ' · Gift set' : ''}</small></div></div></td>
    <td class="r num">${l.qty}</td><td class="r num">${money(l.price)}</td><td class="r num">${money(l.price * l.qty)}</td></tr>`).join('');
  $('#rc-sub').textContent = money(R.subtotal);
  $('#rc-saved').hidden = !(R.saved > 0);
  $('#rc-saved').textContent = `You saved ${money(R.saved)} with bundle prices`;
  $('#rc-fee').textContent = money(R.fee);
  $('#rc-total').textContent = money(R.total);
  $('#rc-note').hidden = !R.note; $('#rc-note').innerHTML = R.note ? `<b>Your note.</b> ${esc(R.note)}` : '';
  $('#rc-report').href = 'report.html' + (R.ref ? '?order=' + R.ref : '');
  $('[data-copy]').hidden = R.sent;
  $('.co-grid').hidden = true; $('.co-empty').hidden = true; $('.co-title').hidden = true; $('.co-done').hidden = false;
}

const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
async function downloadPDF() {
  if (!window.jspdf) await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 48, R_ = W - M;
  const INK = [21, 17, 19], MUTED = [124, 107, 114], ROSE = [184, 52, 95], BLUSH = [251, 229, 235], LINE = [232, 214, 220];
  const color = c => doc.setTextColor(...c);
  let y = M;

  // header: logo left, receipt details right
  try { const logo = await loadImage('images/logo.png'); doc.addImage(logo, 'PNG', M, y - 6, 170, 170 * logo.naturalHeight / logo.naturalWidth); } catch {}
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); color(INK); doc.text('Receipt', R_, y + 12, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  [['Order', R.ref ? '#' + R.ref : '-'], ['Date', R.date], ['Status', R.sent ? 'Paid' : 'Not sent']].forEach(([k, v], i) => {
    const yy = y + 34 + i * 15; color(MUTED); doc.text(k, R_ - 120, yy); color(i === 2 ? (R.sent ? [47, 107, 74] : ROSE) : INK); doc.text(v, R_, yy, { align: 'right' });
  });
  y += 100;
  doc.setDrawColor(...ROSE); doc.setLineWidth(1.2); doc.line(M, y, R_, y); y += 28;

  // billed to / deliver to
  const col2 = M + (R_ - M) / 2;
  const block = (x, title, lines) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); color(ROSE); doc.text(title.toUpperCase(), x, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); color(INK);
    let yy = y + 18; lines.forEach(t => doc.splitTextToSize(t, (R_ - M) / 2 - 16).forEach(s => { doc.text(s, x, yy); yy += 15; }));
    return yy;
  };
  y = Math.max(block(M, 'Billed to', [R.name, R.email, R.phone]), block(col2, 'Deliver to', [R.name, R.address, R.cityLine])) + 16;

  // items table
  const cQty = R_ - 170, cPrice = R_ - 90;
  doc.setFillColor(...BLUSH); doc.rect(M, y, R_ - M, 26, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); color(INK);
  doc.text('ITEM', M + 10, y + 17); doc.text('QTY', cQty, y + 17, { align: 'right' }); doc.text('PRICE', cPrice, y + 17, { align: 'right' }); doc.text('AMOUNT', R_ - 10, y + 17, { align: 'right' });
  y += 26;
  R.lines.forEach(l => {
    if (y > H - 200) { doc.addPage(); y = M; }
    const nameLines = doc.setFont('helvetica', 'bold').setFontSize(11).splitTextToSize(l.name, cQty - M - 60);
    const rowH = 22 + nameLines.length * 14 + 14;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); color(MUTED); doc.text(l.brand, M + 10, y + 18);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); color(INK); nameLines.forEach((s, i) => doc.text(s, M + 10, y + 33 + i * 14));
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); color(MUTED); doc.text(l.size + (l.set && l.size !== 'Gift set' ? '  ·  Gift set' : ''), M + 10, y + 33 + nameLines.length * 14);
    doc.setFontSize(11); color(INK);
    doc.text(String(l.qty), cQty, y + 26, { align: 'right' }); doc.text(money(l.price), cPrice, y + 26, { align: 'right' }); doc.text(money(l.price * l.qty), R_ - 10, y + 26, { align: 'right' });
    y += rowH; doc.setDrawColor(...LINE); doc.setLineWidth(.6); doc.line(M, y, R_, y);
  });

  // totals
  y += 22; doc.setFontSize(11); color(MUTED); doc.text('Subtotal', cPrice - 40, y); color(INK); doc.text(money(R.subtotal), R_ - 10, y, { align: 'right' });
  if (R.saved > 0) { y += 18; color(ROSE); doc.text(`You saved ${money(R.saved)} with bundle prices`, R_ - 10, y, { align: 'right' }); }
  y += 18; color(MUTED); doc.text('Delivery fee (8%)', cPrice - 40, y); color(INK); doc.text(money(R.fee), R_ - 10, y, { align: 'right' });
  y += 12; doc.setDrawColor(...INK); doc.setLineWidth(.8); doc.line(cPrice - 40, y, R_, y);
  y += 22; doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Total paid', cPrice - 40, y); doc.text(money(R.total), R_ - 10, y, { align: 'right' });
  y += 36;

  if (R.note) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); color(ROSE); doc.text('YOUR NOTE', M, y); y += 15;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); color(INK);
    doc.splitTextToSize(R.note, R_ - M).forEach(s => { doc.text(s, M, y); y += 13; }); y += 12;
  }

  // footer: payment + damage policy
  const reportUrl = new URL('report.html' + (R.ref ? '?order=' + R.ref : ''), location.href).href;
  let fy = Math.max(y + 8, H - 132);
  doc.setDrawColor(...LINE); doc.line(M, fy, R_, fy); fy += 20;
  doc.setFontSize(9); color(MUTED);
  const para = (t) => doc.splitTextToSize(t, R_ - M).forEach(s => { doc.text(s, M, fy); fy += 12; });
  para("Damaged, broken or lost? Report it within 24 hours of the time tracking shows it delivered. After 24 hours with no report, there's no refund.");
  color(ROSE); doc.textWithLink('Report a problem: ' + reportUrl, M, fy, { url: reportUrl }); fy += 18;
  color(MUTED); doc.setFontSize(8);
  doc.text('Divine Essentials', M, fy);

  doc.save(`Divine-Essentials-receipt${R.ref ? '-' + R.ref : ''}.pdf`);
}

$('.co-done').addEventListener('click', async e => {
  if (e.target.closest('[data-copy]')) { navigator.clipboard?.writeText(R.text); toast('Order copied'); }
  const b = e.target.closest('[data-pdf]');
  if (b) {
    b.disabled = true;
    try { await downloadPDF(); } catch (err) { console.error(err); toast("Couldn't make the PDF. Check your connection and try again"); }
    finally { b.disabled = false; }
  }
});


/* ---------- payments: PayPal, card and Apple Pay ----------
   The "paypal" edge function prices the bag from the database, takes the money and saves the order. */
async function payApi(action, body) {
  const cfg = window.SUPABASE;
  let r;
  try {
    r = await fetch(cfg.url.replace(/\/+$/, '') + '/functions/v1/paypal', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey },
      body: JSON.stringify({ action, ...body }),
    });
  } catch { throw new Error("Couldn't reach the shop. Check your connection and try again."); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 402 && j.declined) return j;
  if (!r.ok) throw new Error(j.error || 'Payment could not be completed. Please try again.');
  return j;
}

// Take the money for an approved PayPal order and save the order
async function capturePay(orderID) {
  const d = details(), lines = Object.values(cart);
  const res = await payApi('capture', { orderID, items: bagItems(),
    customer: { name: d.name, phone: d.phone, email: d.email, address: d.address, note: d.note, agreed: !!d.agreed } });
  return { res, done: () => finishOrder(d, lines, String(res.order).slice(0, 8).toUpperCase()) };
}

function setupPayments() {
  if (!PAY.on) return;
  $('.co-submit').hidden = true;
  $('#pay-buttons').hidden = false;
  let failMsg = null;
  const fail = err => { console.error(err); render(); showError(failMsg || err?.message || 'Payment could not be completed. Please try again.'); failMsg = null; };
  const sdk = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(window.PAYPAL.clientId)}&currency=USD&intent=capture&components=buttons,applepay`;
  loadScript(sdk).then(() => {
    paypal.Buttons({
      style: { layout: 'vertical', shape: 'rect', color: 'gold', label: 'pay', height: 48 },
      onClick: (data, actions) => formReady() ? actions.resolve() : actions.reject(),
      createOrder: () => payApi('create', { items: bagItems() }).then(r => r.id).catch(e => { failMsg = e.message; throw e; }),
      onApprove: async (data, actions) => {
        toast('Finishing your payment…');
        try {
          const { res, done } = await capturePay(data.orderID);
          if (res.declined) return actions.restart(); // card declined: PayPal lets them pick another way to pay
          done();
        } catch (e) { fail(e); }
      },
      onError: fail,
    }).render('#pp-buttons');
    setupApplePay().catch(err => console.warn('Apple Pay not available', err));
  }).catch(() => showError("The payment buttons couldn't load. Check your connection and refresh the page."));
}

// Apple Pay shows only in Safari on a device with a card in Apple Wallet, on a domain registered in PayPal
async function setupApplePay() {
  if (!window.ApplePaySession?.canMakePayments?.() || !window.paypal?.Applepay) return;
  const ap = paypal.Applepay();
  const cfg = await ap.config();
  if (!cfg.isEligible) return;
  await loadScript('https://applepay.cdn-apple.com/jsapi/1.latest/apple-pay-sdk.js');
  const slot = $('#pp-apple');
  slot.innerHTML = '<apple-pay-button buttonstyle="black" type="buy" locale="en-US"></apple-pay-button>';
  slot.hidden = false;
  slot.firstElementChild.addEventListener('click', () => {
    if (!formReady()) return;
    const session = new ApplePaySession(4, {
      countryCode: cfg.countryCode, merchantCapabilities: cfg.merchantCapabilities, supportedNetworks: cfg.supportedNetworks,
      currencyCode: 'USD', requiredBillingContactFields: ['postalAddress'],
      lineItems: [{ label: 'Items', amount: subtotal().toFixed(2) }, { label: 'Delivery fee (8%)', amount: fee().toFixed(2) }],
      total: { label: 'Divine Essentials', type: 'final', amount: total().toFixed(2) },
    });
    session.onvalidatemerchant = e => ap.validateMerchant({ validationUrl: e.validationURL })
      .then(v => session.completeMerchantValidation(v.merchantSession))
      .catch(err => { console.error(err); session.abort(); showError("Apple Pay isn't available right now. Please use another way to pay."); });
    session.onpaymentauthorized = async e => {
      try {
        const { id } = await payApi('create', { items: bagItems() });
        await ap.confirmOrder({ orderId: id, token: e.payment.token, billingContact: e.payment.billingContact });
        const { res, done } = await capturePay(id);
        if (res.declined) throw new Error('Your card was declined. Please try another card or way to pay.');
        session.completePayment(ApplePaySession.STATUS_SUCCESS);
        done();
      } catch (err) {
        session.completePayment(ApplePaySession.STATUS_FAILURE);
        console.error(err); render(); showError(err?.message || 'Apple Pay could not be completed. Please try again.');
      }
    };
    session.begin();
  });
}

render();
setupPayments();
