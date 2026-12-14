// Kiera's catalog. Edit prices, add or remove brands and sets here; the shop updates itself.
// Bottles: one card per perfume, with a photo in images/.
// Sets: Kiera confirms which 4 scents are included.
window.SHOP = {
  name: 'Divine Essentials',
  currency: '$',
  contact: {
    instagram: '', // e.g. 'divine.essentials'
    email: '',     // e.g. 'orders@divineessentials.com'
    phone: '',     // e.g. '+1 555 000 0000'
  },
};

const B = 75, S = 125;
const FULL = '3.4 oz / 100 ml', HALF = '1.7 oz / 50 ml', MINI4 = '4 × 30 ml';

window.PRODUCTS = [
  // ---- In stock now: named perfumes with a photo (img = file in images/, without .jpg)
  { brand: 'Maison Francis Kurkdjian', name: 'Baccarat Rouge 540 Eau de Parfum', size: '2.4 oz / 70 ml', price: B, img: 'br540-edp' },
  { brand: 'Maison Francis Kurkdjian', name: 'Baccarat Rouge 540 Extrait', size: '2.4 oz / 70 ml', price: B, img: 'br540-extrait' },
  { brand: 'Chanel', name: 'Bleu de Chanel Eau de Parfum', size: FULL, price: B, img: 'bleu-de-chanel-edp' },
  { brand: 'Versace', name: 'Eros Parfum', size: FULL, price: B, img: 'eros-parfum' },
  { brand: 'Tom Ford', name: 'Ombré Leather', size: FULL, price: B, img: 'ombre-leather' },
  { brand: 'Paco Rabanne', name: '1 Million', size: FULL, price: B, img: '1-million' },
  { brand: 'Valentino', name: 'Uomo Born in Roma', size: FULL, price: B, img: 'born-in-roma-uomo' },
  { brand: 'Valentino', name: 'Uomo Born in Roma Coral Fantasy', size: FULL, price: B, img: 'born-in-roma-coral' },
  { brand: 'Parfums de Marly', name: 'Delina Exclusif', size: '2.5 oz / 75 ml', price: B, img: 'delina-exclusif' },
  { brand: 'Burberry', name: 'Her Eau de Parfum', size: '3.3 oz / 100 ml', price: B, img: 'burberry-her' },
  { brand: 'Byredo', name: "Bal d'Afrique", size: '3.3 oz / 100 ml', price: B, img: 'bal-dafrique' },
  { brand: 'Louis Vuitton', name: 'Attrape-Rêves', size: FULL, price: B, img: 'lv-attrape-reves' },
  { brand: 'Louis Vuitton', name: 'Afternoon Swim', size: FULL, price: B, img: 'lv-afternoon-swim' },
  { brand: 'Louis Vuitton', name: 'Ombre Nomade', size: FULL, price: B, img: 'lv-ombre-nomade' },
  { brand: 'Bond No. 9', name: 'Lafayette Street', size: '3.3 oz / 100 ml', price: B, img: 'lafayette-street' },
  { brand: 'Bond No. 9', name: 'New York Nights', size: '3.3 oz / 100 ml', price: B, img: 'new-york-nights' },
  { brand: 'Bond No. 9', name: 'TriBeCa', size: '3.3 oz / 100 ml', price: B, img: 'tribeca' },

  // ---- Sets: hidden until Kiera confirms what is inside each one. Remove the // to show a set again.
  // { type: 'set', brand: 'Dior', name: "Women's set of 4", size: MINI4, price: S },
  // { type: 'set', brand: 'Maison Francis Kurkdjian', name: 'Unisex set of 4', size: MINI4, price: S },
  // { type: 'set', brand: 'Valentino', name: 'Unisex set of 4', size: MINI4, price: S },
  // { type: 'set', brand: 'Louis Vuitton', name: 'Set of 4', size: MINI4, price: S },
  // { type: 'set', brand: 'Louis Vuitton', name: 'Unisex set of 4', size: MINI4, price: S },
  // { type: 'set', brand: 'Chanel', name: "Women's set", size: 'Gift set', price: S },
  // { type: 'set', brand: 'Chanel', name: 'Unisex set', size: 'Gift set', price: S },
  // { type: 'set', brand: 'Le Labo', name: 'Unisex set', size: 'Gift set', price: S },
  // { type: 'set', brand: 'Creed', name: "Men's set of 4", size: MINI4, price: S },
];
