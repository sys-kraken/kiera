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
  const c = [];
  if (contact.instagram) c.push(`<li><a href="https://instagram.com/${encodeURIComponent(contact.instagram)}" target="_blank" rel="noopener">Instagram @${esc(contact.instagram)}</a></li>`);
  if (contact.email) c.push(`<li><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>`);
  if (contact.phone) c.push(`<li><a href="tel:${contact.phone.replace(/[^+\d]/g, '')}">${esc(contact.phone)}</a></li>`);
  if (!c.length) c.push('<li>Questions? Add a note at checkout</li>');

  el.innerHTML = `
  <div class="wrap foot-top">
    <div class="foot-brand">
      <a href="${home || '#'}"><img src="images/logo-light.png" alt="Divine Essentials" width="1300" height="468" loading="lazy"></a>
      <p>Designer and niche perfume from my own shelf, delivered to your door.</p>
    </div>
    <nav class="foot-col" aria-label="Shop">
      <h4>Shop</h4>
      ${filterLink('all', 'All perfume')}
      ${filterLink('bottle', 'Full bottles')}
      ${filterLink('set', 'Gift sets')}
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
    <div class="foot-col">
      <h4>Contact</h4>
      <ul class="contact">${c.join('')}</ul>
    </div>
  </div>
  <div class="wrap foot-bottom">
    <span>© ${new Date().getFullYear()} Divine Essentials</span>
    <p>Brand names are used only to describe each bottle. Divine Essentials isn't affiliated with any fragrance house.</p>
  </div>`;
})();
