// Kiera's catalog. Edit prices, add or remove bottles here; the shop updates itself.
// type: single | set   ·   for: him | her | unisex
// img: photo file in images/ (without .jpg); sets use imgs: [...]. Without a photo the shop draws a bottle.
// look: liquid colour, bottle shape (tall, square, round, flask, slim, block) and cap (black, gold, silver, clear, white, wood)
window.SHOP = {
  name: 'Kiera Collection',
  currency: '$',
  contact: {
    instagram: '', // e.g. 'kiera.collection'
    email: '',     // e.g. 'orders@kieracollection.com'
    phone: '',     // e.g. '+1 555 000 0000'
  },
};

const B = 75, S = 125;
window.PRODUCTS = [
  // ---- For him
  { brand: 'Creed', name: 'Aventus', size: '100 ml', for: 'him', family: 'Fruity woody', price: B, img: 'aventus', look: ['#e9e4d6', 'tall', 'silver'] },
  { brand: 'Dior', name: 'Sauvage Eau de Parfum', size: '100 ml', for: 'him', family: 'Aromatic fresh', price: B, img: 'sauvage-edp', look: ['#4a6a95', 'block', 'black'] },
  { brand: 'Dior', name: 'Sauvage Elixir', size: '60 ml', for: 'him', family: 'Spicy woody', price: B, img: 'sauvage-elixir', look: ['#7a4a2a', 'block', 'black'] },
  { brand: 'Chanel', name: 'Bleu de Chanel Parfum', size: '100 ml', for: 'him', family: 'Woody aromatic', price: B, img: 'bleu-de-chanel-parfum', look: ['#1f3557', 'block', 'black'] },
  { brand: 'Tom Ford', name: 'Ombré Leather', size: '100 ml', for: 'unisex', family: 'Leather', price: B, img: 'ombre-leather', look: ['#2a2420', 'square', 'black'] },
  { brand: 'Tom Ford', name: 'Lost Cherry', size: '50 ml', for: 'unisex', family: 'Gourmand cherry', price: B, img: 'lost-cherry', look: ['#7d1a22', 'square', 'gold'] },
  { brand: 'Paco Rabanne', name: '1 Million Parfum', size: '100 ml', for: 'him', family: 'Amber woody', price: B, img: '1-million-parfum', look: ['#d4a73a', 'block', 'gold'] },
  { brand: 'Paco Rabanne', name: '1 Million Royal', size: '100 ml', for: 'him', family: 'Woody aromatic', price: B, img: '1-million-royal', look: ['#c9952e', 'block', 'gold'] },
  { brand: 'Valentino', name: 'Born in Roma Uomo', size: '100 ml', for: 'him', family: 'Woody spicy', price: B, img: 'born-in-roma-uomo', look: ['#2b2a33', 'square', 'black'] },
  { brand: 'Giorgio Armani', name: 'Stronger With You Intensely', size: '100 ml', for: 'him', family: 'Amber spicy', price: B, img: 'swy-intensely', look: ['#8a4a22', 'round', 'black'] },
  { brand: 'Giorgio Armani', name: 'Stronger With You Absolutely', size: '100 ml', for: 'him', family: 'Amber woody', price: B, img: 'swy-absolutely', look: ['#5a2a1a', 'round', 'black'] },
  { brand: 'Giorgio Armani', name: 'Acqua di Giò', size: '100 ml', for: 'him', family: 'Aquatic fresh', price: B, img: 'acqua-di-gio', look: ['#dfe6e8', 'flask', 'silver'] },
  { brand: 'Prada', name: 'Luna Rossa Ocean', size: '100 ml', for: 'him', family: 'Aromatic fresh', price: B, img: 'luna-rossa-ocean', look: ['#2c3a52', 'block', 'silver'] },
  { brand: 'Versace', name: 'Eros', size: '100 ml', for: 'him', family: 'Aromatic fougère', price: B, img: 'eros', look: ['#3a9a9a', 'flask', 'gold'] },
  { brand: 'Versace', name: 'Eros Flame', size: '100 ml', for: 'him', family: 'Spicy woody', price: B, img: 'eros-flame', look: ['#a01e22', 'flask', 'gold'] },
  { brand: 'Yves Saint Laurent', name: 'MYSLF', size: '100 ml', for: 'him', family: 'Woody floral', price: B, img: 'myslf', look: ['#e8e6e0', 'block', 'black'] },
  { brand: 'Gucci', name: 'Guilty Parfum Pour Homme', size: '90 ml', for: 'him', family: 'Aromatic woody', price: B, img: 'guilty-parfum-homme', look: ['#3b3a36', 'tall', 'silver'] },
  { brand: 'Carolina Herrera', name: 'Bad Boy Cobalt', size: '100 ml', for: 'him', family: 'Woody aromatic', price: B, img: 'bad-boy-cobalt', look: ['#263c7a', 'slim', 'black'] },
  { brand: 'Dolce & Gabbana', name: 'K', size: '100 ml', for: 'him', family: 'Citrus woody', price: B, img: 'k-dg', look: ['#8a2a2a', 'block', 'gold'] },
  { brand: 'Clive Christian', name: 'VIII Rococo Immortelle', size: '50 ml', for: 'unisex', family: 'Amber spicy', price: B, img: 'rococo-immortelle', look: ['#a86a2a', 'tall', 'gold'] },
  { brand: 'Initio', name: 'Side Effect', size: '90 ml', for: 'unisex', family: 'Amber spicy', price: B, img: 'side-effect', look: ['#5a2a3a', 'square', 'white'] },
  { brand: 'Calvin Klein', name: 'CK One', size: '100 ml', for: 'unisex', family: 'Citrus aromatic', price: B, img: 'ck-one', look: ['#e8ece6', 'flask', 'silver'] },

  // ---- For her
  { brand: 'Dior', name: "J'adore Eau de Parfum", size: '100 ml', for: 'her', family: 'Floral', price: B, img: 'jadore', look: ['#e1b54a', 'round', 'gold'] },
  { brand: 'Dior', name: "J'adore L'Or", size: '50 ml', for: 'her', family: 'Floral', price: B, img: 'jadore-lor', look: ['#d39a2e', 'round', 'gold'] },
  { brand: 'Parfums de Marly', name: 'Delina', size: '75 ml', for: 'her', family: 'Floral fruity', price: B, img: 'delina', look: ['#f1c6cf', 'tall', 'gold'] },
  { brand: 'Parfums de Marly', name: 'Delina Exclusif', size: '75 ml', for: 'her', family: 'Amber floral', price: B, img: 'delina-exclusif', look: ['#e79aa8', 'tall', 'gold'] },
  { brand: 'Carolina Herrera', name: 'Good Girl Blush', size: '80 ml', for: 'her', family: 'Floral', price: B, img: 'good-girl-blush', look: ['#f2b9c1', 'slim', 'gold'] },
  { brand: 'Valentino', name: 'Donna Born in Roma', size: '100 ml', for: 'her', family: 'Amber vanilla', price: B, img: 'donna-born-in-roma', look: ['#e9c7c9', 'square', 'gold'] },
  { brand: 'Yves Saint Laurent', name: 'Black Opium', size: '90 ml', for: 'her', family: 'Gourmand coffee', price: B, img: 'black-opium', look: ['#3a1f3a', 'block', 'black'] },
  { brand: 'Jimmy Choo', name: 'I Want Choo', size: '100 ml', for: 'her', family: 'Amber floral', price: B, img: 'i-want-choo', look: ['#d88a6a', 'round', 'gold'] },
  { brand: 'Jimmy Choo', name: 'I Want Choo Forever', size: '100 ml', for: 'her', family: 'Floral', price: B, img: 'i-want-choo-forever', look: ['#c97a5a', 'round', 'black'] },
  { brand: 'Jimmy Choo', name: 'I Want Choo Le Parfum', size: '100 ml', for: 'her', family: 'Amber floral', price: B, img: 'i-want-choo-le-parfum', look: ['#d6a24a', 'round', 'gold'] },
  { brand: 'Burberry', name: 'Her Eau de Parfum', size: '100 ml', for: 'her', family: 'Fruity gourmand', price: B, img: 'burberry-her', look: ['#e7b7b0', 'square', 'black'] },
  { brand: 'Dolce & Gabbana', name: 'Light Blue', size: '100 ml', for: 'her', family: 'Citrus fresh', price: B, img: 'light-blue', look: ['#cfe2ee', 'block', 'white'] },
  { brand: 'Lancôme', name: 'La Vie Est Belle', size: '100 ml', for: 'her', family: 'Gourmand floral', price: B, img: 'la-vie-est-belle', look: ['#e9b7a3', 'round', 'clear'] },

  // ---- Niche and unisex
  { brand: 'Maison Francis Kurkdjian', name: 'Baccarat Rouge 540 Extrait', size: '70 ml', for: 'unisex', family: 'Amber woody', price: B, img: 'br540-extrait', look: ['#a3201f', 'square', 'gold'] },
  { brand: 'Byredo', name: "Bal d'Afrique", size: '100 ml', for: 'unisex', family: 'Woody citrus', price: B, img: 'bal-dafrique', look: ['#f0ece2', 'square', 'black'] },
  { brand: 'Bond No. 9', name: 'Greenwich Village', size: '100 ml', for: 'unisex', family: 'Floral gourmand', price: B, img: 'greenwich-village', look: ['#1c8f8a', 'flask', 'wood'] },
  { brand: 'Bond No. 9', name: 'TriBeCa', size: '100 ml', for: 'unisex', family: 'Gourmand', price: B, img: 'tribeca', look: ['#e4dccb', 'flask', 'gold'] },
  { brand: 'Bond No. 9', name: 'New York Nights', size: '100 ml', for: 'unisex', family: 'Amber spicy', price: B, img: 'new-york-nights', look: ['#3a3a8a', 'flask', 'silver'] },
  { brand: 'Bond No. 9', name: 'Lafayette Street', size: '100 ml', for: 'unisex', family: 'Woody spicy', price: B, img: 'lafayette-street', look: ['#232323', 'flask', 'silver'] },
  { brand: 'Louis Vuitton', name: 'Imagination', size: '100 ml', for: 'him', family: 'Citrus fresh', price: B, img: 'lv-imagination', look: ['#e7e2d4', 'tall', 'black'] },
  { brand: 'Louis Vuitton', name: 'Afternoon Swim', size: '100 ml', for: 'unisex', family: 'Citrus aquatic', price: B, img: 'lv-afternoon-swim', look: ['#f2b27a', 'tall', 'silver'] },
  { brand: 'Louis Vuitton', name: 'Pacific Chill', size: '100 ml', for: 'unisex', family: 'Citrus aromatic', price: B, img: 'lv-pacific-chill', look: ['#a7d3c6', 'tall', 'silver'] },
  { brand: 'Louis Vuitton', name: 'Ombre Nomade', size: '100 ml', for: 'unisex', family: 'Oud woody', price: B, img: 'lv-ombre-nomade', look: ['#5a2a1a', 'tall', 'black'] },
  { brand: 'Louis Vuitton', name: 'Attrape-Rêves', size: '100 ml', for: 'her', family: 'Floral gourmand', price: 100, img: 'lv-attrape-reves', look: ['#e8a58a', 'tall', 'gold'] },
  { brand: 'Louis Vuitton', name: 'Symphony', size: '100 ml', for: 'unisex', family: 'Citrus aromatic', price: 200, img: 'lv-symphony', look: ['#cfd6e8', 'tall', 'silver'] },

  // ---- Sets
  { type: 'set', brand: 'Maison Francis Kurkdjian', name: 'Set of 4', size: '4 × 30 ml', for: 'unisex', family: 'Baccarat Rouge 540 and more', price: S, items: ['#a3201f', '#e9c97a', '#f2f0ea', '#1e2230'], imgs: ['br540-extrait'] },
  { type: 'set', brand: 'Louis Vuitton', name: 'Set of 4', size: '4 × 30 ml', for: 'unisex', family: 'Imagination, California Dream, Pacific Chill, City of Stars', price: S, items: ['#e7e2d4', '#f2a7a0', '#a7d3c6', '#e8806a'], imgs: ['lv-imagination', 'lv-california-dream', 'lv-pacific-chill', 'lv-city-of-stars'] },
  { type: 'set', brand: 'Dior', name: 'Set of 4', size: '4 × 30 ml', for: 'her', family: "J'adore, Miss Dior, Dior Addict, Joy", price: S, items: ['#e1b54a', '#f2b9c8', '#e889a8', '#f0c9d6'], imgs: ['jadore', 'miss-dior', 'dior-addict', 'joy-dior'] },
  { type: 'set', brand: 'Creed', name: 'Set of 4', size: '4 × 30 ml', for: 'him', family: 'Aventus, Silver Mountain Water, Millésime Impérial, Green Irish Tweed', price: S, items: ['#2a2a2a', '#e6eef2', '#e1b54a', '#3a5a3a'], imgs: ['aventus', 'creed-smw', 'creed-millesime', 'creed-git'] },
  { type: 'set', brand: 'Valentino', name: 'Born in Roma set of 4', size: '4 × 30 ml', for: 'unisex', family: 'Uomo and Donna favourites', price: S, items: ['#2b2a33', '#e9c7c9', '#6a3a7a', '#c9a06a'], imgs: ['born-in-roma-uomo', 'donna-born-in-roma'] },
];
