// Report a problem: damaged, broken or lost orders. Photos go to the private report-photos bucket,
// the report to public.reports; both are only readable from the admin page.
const $ = (s, el = document) => el.querySelector(s);
const DB = window.DB || { on: false };
const form = $('#rp-form');
const MAX_PHOTOS = 4;
let photos = []; // { blob, url, path once uploaded }
let reportId = null, nextPhoto = 0;

// Order number from a link like report.html?order=8DA0C8C4
const qOrder = new URLSearchParams(location.search).get('order');
if (qOrder) form.order_ref.value = qOrder.slice(0, 40);

// Delivery time can't be in the future; warn when it's past the 24 hour window
const pad = n => String(n).padStart(2, '0');
const localNow = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
form.delivered_at.max = localNow();
const checkLate = () => {
  const v = form.delivered_at.value;
  $('.rp-late').hidden = !v || Date.now() - new Date(v).getTime() <= 24 * 3600e3;
};
form.delivered_at.addEventListener('change', checkLate);

/* ---------- photos: shrink in the browser, then upload on send ---------- */
const shrink = f => new Promise((resolve, reject) => {
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob(b => b ? resolve(b) : reject(new Error('Could not read that photo')), 'image/jpeg', .85);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That photo type can't be used. Try a JPG or PNG")); };
  img.src = url;
});
const renderPhotos = () => {
  $('#rp-photos').innerHTML = photos.map((p, i) => `<figure><img src="${p.url}" alt="Photo ${i + 1}"><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button></figure>`).join('');
  $('.rp-add').hidden = photos.length >= MAX_PHOTOS;
};
$('#rp-file').addEventListener('change', async e => {
  for (const f of [...e.target.files].slice(0, MAX_PHOTOS - photos.length)) {
    try { const blob = await shrink(f); photos.push({ blob, url: URL.createObjectURL(blob) }); }
    catch (x) { toast(x.message); }
  }
  e.target.value = ''; renderPhotos();
});
$('#rp-photos').addEventListener('click', e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  URL.revokeObjectURL(photos[+b.dataset.rm].url); photos.splice(+b.dataset.rm, 1); renderPhotos();
});

/* ---------- send ---------- */
const showError = msg => { const el = $('.co-error'); el.textContent = msg; el.hidden = !msg; if (msg) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
form.addEventListener('submit', async e => {
  e.preventDefault(); showError('');
  if (!form.checkValidity()) {
    form.classList.add('tried');
    const bad = form.querySelector(':invalid'); bad?.focus();
    return showError(bad?.type === 'radio' ? 'Please choose what happened' : 'Please fill in the highlighted fields');
  }
  if (!DB.on) return showError("Reports can't be sent right now. Please try again later.");
  const d = Object.fromEntries(new FormData(form));
  const btn = $('.co-submit'); btn.disabled = true; btn.textContent = photos.length ? 'Uploading photos…' : 'Sending…';
  // Keep one id across retries so photos that already uploaded aren't sent twice
  reportId ??= crypto.randomUUID();
  const id = reportId;
  try {
    const paths = [];
    for (const p of photos) {
      if (!p.path) { const path = `${id}/${nextPhoto++}.jpg`; await DB.upload('report-photos', path, p.blob); p.path = path; }
      paths.push(p.path);
    }
    btn.textContent = 'Sending…';
    await DB.insert('reports', { id, order_ref: d.order_ref.trim().replace(/^#/, '').toUpperCase(), name: d.name.trim(), email: d.email.trim(),
      phone: d.phone.trim() || null, issue: d.issue, delivered_at: new Date(d.delivered_at).toISOString(), details: d.details.trim(), photos: paths });
  } catch (err) {
    // 409 on a retry means the first try did arrive (same id): treat it as sent
    if (!/^409\b/.test(err.message || '')) {
      console.error('Report not sent', err);
      btn.disabled = false; btn.textContent = 'Send report';
      return showError("Your report couldn't be sent. Check your connection and try again.");
    }
  }
  $('.rp-done-name').textContent = d.name.trim().split(' ')[0];
  $('.rp-done-order').textContent = '#' + d.order_ref.trim().replace(/^#/, '').toUpperCase();
  $('.rp-done-phone').textContent = d.phone.trim() ? ' or text' : '';
  form.hidden = true; $('.rp-intro').hidden = true; $('.rp-done').hidden = false;
  window.scrollTo({ top: 0 });
});

let tt; function toast(msg) { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200); }
