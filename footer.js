// One footer for every shop page (index, checkout, report). Edit it here.
// Load it before db.js so the shop's filter links (data-filter) exist when app.js starts.
(() => {
  const el = document.getElementById('site-foot');
  if (!el) return;
  const onShop = !!document.getElementById('shop');
  const home = onShop ? '' : 'index.html';
  const contact = (window.SHOP || {}).contact || {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Off the shop page the filter travels in the link (index.html?show=set#shop)
  const filterLink = (f, label) => onShop ? `<a href="#shop" data-filter="${f}">${label}</a>` : `<a href="index.html${f === 'all' ? '' : '?show=' + f}#shop">${label}</a>`;
  const ICON = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 2c-3.1 0-3.5 0-4.7.1-1.1.1-1.7.2-2 .4-.5.2-.9.4-1.3.8-.4.4-.6.8-.8 1.3-.2.4-.3 1-.4 2-.1 1.2-.1 1.6-.1 4.7s0 3.5.1 4.7c.1 1.1.2 1.7.4 2 .2.5.4.9.8 1.3.4.4.8.6 1.3.8.4.2 1 .3 2 .4 1.2.1 1.6.1 4.7.1s3.5 0 4.7-.1c1.1-.1 1.7-.2 2-.4.5-.2.9-.4 1.3-.8.4-.4.6-.8.8-1.3.2-.4.3-1 .4-2 .1-1.2.1-1.6.1-4.7s0-3.5-.1-4.7c-.1-1.1-.2-1.7-.4-2-.2-.5-.4-.9-.8-1.3-.4-.4-.8-.6-1.3-.8-.4-.2-1-.3-2-.4-1.2-.1-1.6-.1-4.7-.1zm0 3.1a4.7 4.7 0 1 1 0 9.4 4.7 4.7 0 0 1 0-9.4zm0 7.7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm4.9-8.9a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21.9v-7.7h2.6l.4-3h-3v-1.9c0-.9.2-1.5 1.5-1.5h1.6V5.1c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6v7.7C5.6 21.2 2 17 2 12 2 6.5 6.5 2 12 2s10 4.5 10 10c0 5-3.6 9.2-8.5 9.9z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M3.5 6h17v12h-17zM3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
    text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M4 5h16v11H9l-5 4z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M5 3.5h3.2l1.6 4.2-2.1 1.4a11 11 0 0 0 5.2 5.2l1.4-2.1 4.2 1.6V17a2.5 2.5 0 0 1-2.7 2.5C9.6 19 5 14.4 4.5 6.2A2.5 2.5 0 0 1 7 3.5"/></svg>',
  };
  const c = [], social = [];
  if (contact.instagram) social.push(`<a class="social" href="https://instagram.com/${encodeURIComponent(contact.instagram)}" target="_blank" rel="noopener" aria-label="Instagram @${esc(contact.instagram)}" title="Instagram">${ICON.instagram}</a>`);
  if (contact.facebook) social.push(`<a class="social" href="${esc(contact.facebook)}" target="_blank" rel="noopener" aria-label="Facebook" title="Facebook">${ICON.facebook}</a>`);
  if (social.length) c.push(`<li class="socials">${social.join('')}</li>`);
  if (contact.phone) c.push(`<li><a class="phone" href="tel:${contact.phone.replace(/[^+\d]/g, '')}">${ICON.phone}<span>Call or text<br>${esc(contact.phone)}</span></a></li>`);
  if (contact.email) c.push(`<li><a class="phone" href="mailto:${esc(contact.email)}">${ICON.email}<span>${esc(contact.email)}</span></a></li>`);
  if (!c.length) c.push('<li>Questions? Add a note at checkout</li>');

  el.innerHTML = `
  <div class="wrap foot-top">
    <div class="foot-brand">
      <a href="${home || '#'}"><img src="images/logo-light.png" alt="Divine Essentials" width="1300" height="468" loading="lazy"></a>
      <p>Designer perfume and headphones, delivered to your door or ready for pickup.</p>
    </div>
    <nav class="foot-col" aria-label="Shop">
      <h4>Shop</h4>
      ${filterLink('all', 'Shop all')}
      ${filterLink('bottle', 'Full bottles')}
      ${filterLink('set', 'Gift sets')}
      ${filterLink('headphones', 'Headphones')}
      <a href="checkout.html">Checkout</a>
    </nav>
    <nav class="foot-col" aria-label="Help">
      <h4>Help</h4>
      <a href="${home}#how">How ordering works</a>
      <a href="${home}#policies">Delivery and refunds</a>
      <a href="report.html">Report a problem</a>
      <a href="${home}#faq">Questions</a>
      <a href="${home}#reviews">Reviews</a>
    </nav>
    <div class="foot-col" id="contact">
      <h4>Contact</h4>
      <ul class="contact">${c.join('')}</ul>
    </div>
  </div>
  <div class="wrap foot-bottom">
    <span>© ${new Date().getFullYear()} Divine Essentials</span>
    <button class="share-btn" type="button" data-share><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7.5h14V12"/></svg>Share this shop</button>
  </div>`;

  // Share: the phone's own share sheet when there is one, otherwise a menu of networks
  const X_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.2l-4.9-6.3L5.4 21H2.3l7.2-8.3L1.9 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>';
  const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.5-.7-2.2-1.4-.6-.5-1-1.1-1.3-1.7-.1-.2 0-.4.1-.5l.4-.5.3-.4c.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s1 2.6 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.3-.5-.4z"/></svg>';
  const LINK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>';
  const shareUrl = new URL('./', location.href).href;
  const shareText = 'Designer perfume and AirPods Max headphones, priced to move. Divine Essentials';
  const u = encodeURIComponent(shareUrl), t = encodeURIComponent(shareText);
  const nets = [
    [`https://www.facebook.com/sharer/sharer.php?u=${u}`, 'facebook', 'Facebook', ICON.facebook],
    [`https://x.com/intent/post?url=${u}&text=${t}`, 'xcom', 'X', X_ICON],
    [`https://wa.me/?text=${t}%20${u}`, 'whatsapp', 'WhatsApp', WA_ICON],
    [`sms:?&body=${t}%20${u}`, 'text', 'Text', ICON.text],
    [`mailto:?subject=${encodeURIComponent('Divine Essentials')}&body=${t}%0A${u}`, 'email', 'Email', ICON.email],
  ];
  const sh = document.createElement('dialog');
  sh.className = 'reach';
  sh.setAttribute('aria-labelledby', 'share-title');
  sh.innerHTML = `
    <button class="x" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    <h3 id="share-title">Share this shop</h3>
    <p>Know someone who'd love these? Send them the link.</p>
    <ul class="reach-list share-list">${nets.map(([href, cls, name, svg]) => `<li><a href="${href}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ''}><span class="reach-ic ${cls}">${svg}</span><span><b>${name}</b></span></a></li>`).join('')}
      <li><button type="button" data-copy-link><span class="reach-ic">${LINK_ICON}</span><span><b>Copy link</b></span></button></li></ul>`;
  document.body.appendChild(sh);
  sh.querySelector('.x').addEventListener('click', () => sh.close());
  sh.addEventListener('click', e => { if (e.target === sh) sh.close(); });
  sh.querySelector('[data-copy-link]').addEventListener('click', async e => {
    const b = e.currentTarget.querySelector('b');
    try { await navigator.clipboard.writeText(shareUrl); b.textContent = 'Link copied'; }
    catch { b.textContent = 'Copy failed, press and hold the link'; }
    setTimeout(() => { b.textContent = 'Copy link'; }, 2500);
  });
  document.querySelectorAll('[data-share]').forEach(btn => btn.addEventListener('click', async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Divine Essentials', text: shareText, url: shareUrl }); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    sh.showModal();
  }));

  // Request modal: opens from any link marked data-reach (the top banner)
  const tel = (contact.phone || '').replace(/[^+\d]/g, '');
  const ways = [
    contact.instagram && [`https://ig.me/m/${encodeURIComponent(contact.instagram)}`, 'instagram', 'Instagram', '@' + contact.instagram],
    contact.facebook && [contact.facebook, 'facebook', 'Facebook', 'Message me on Facebook'],
    tel && [`sms:${tel}`, 'text', 'Text', contact.phone],
    tel && [`tel:${tel}`, 'phone', 'Call', contact.phone],
    contact.email && [`mailto:${contact.email}?subject=${encodeURIComponent('Product request')}`, 'email', 'Email', contact.email],
  ].filter(Boolean);
  if (!ways.length) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'reach';
  dlg.setAttribute('aria-labelledby', 'reach-title');
  dlg.innerHTML = `
    <button class="x" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    <h3 id="reach-title">Send me a request</h3>
    <p>Tell me what you're looking for. If I can get it, I'll let you know and add it to the shop.</p>
    <ul class="reach-list">${ways.map(([href, icon, name, sub]) => `<li><a href="${esc(href)}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ''}><span class="reach-ic ${icon}">${ICON[icon]}</span><span><b>${name}</b><small>${esc(sub)}</small></span></a></li>`).join('')}</ul>`;
  document.body.appendChild(dlg);
  dlg.querySelector('.x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.querySelectorAll('[data-reach]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); dlg.showModal(); }));
})();
