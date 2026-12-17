// Bundle prices: the more items in the bag (any mix of bottles, sets and headphones),
// the lower the price of every item. The database (price_tiers table) has the same
// prices and decides what is charged; db.js replaces these with the database's copy.
window.DEALS = {
  // Highest tier first. Prices are per item.
  tiers: [
    { min: 10, bottle: 45, set: 95, headphones: 170 },
    { min: 5, bottle: 55, set: 115, headphones: 180 },
  ],
  // The tier a bag of n items gets, or null
  tier(n) { return this.tiers.find(t => n >= t.min) || null; },
  // The next tier up from n items, or null at the best price
  next(n) { return [...this.tiers].reverse().find(t => n < t.min) || null; },
  // Price of one item when the bag holds n items in total (never above its normal price)
  unit(p, n) {
    const t = this.tier(n), d = t && t[p.type || 'bottle'];
    return d != null ? Math.min(p.price, d) : p.price;
  },
  // Price of one item at a given tier
  at(p, t) { const d = t[p.type || 'bottle']; return d != null ? Math.min(p.price, d) : p.price; },
  // "bottles $55, sets $115, AirPods Max $180" for a tier
  list(t, money) {
    return [['bottle', 'bottles'], ['set', 'sets'], ['headphones', 'AirPods Max']]
      .filter(([k]) => t[k] != null).map(([k, name]) => `${name} ${money(t[k])}`).join(', ');
  },
  // The message and progress bar shown in the bag and at checkout, for n items saving `saved`
  nudge(n, saved, money) {
    if (!this.tiers.length) return '';
    const now = this.tier(n), next = this.next(n), more = next ? next.min - n : 0;
    const items = k => `${k} more item${k === 1 ? '' : 's'}`;
    const msg = !now ? `Add <b>${items(more)}</b> and every item drops in price: ${this.list(next, money)}.`
      : next ? `<b>Bundle price unlocked.</b> You're saving ${money(saved)}. Add <b>${items(more)}</b> for ${this.list(next, money)}.`
      : `<b>Bundle price unlocked.</b> You're saving ${money(saved)}. You're getting the lowest price: ${this.list(now, money)}.`;
    const goal = next ? next.min : now.min;
    const bar = `<div class="nudge-bar" role="progressbar" aria-label="Items toward the next bundle price" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(n, goal)}"><span style="width:${Math.min(1, n / goal) * 100}%"></span></div><small>${next || n === goal ? `${n} of ${goal} items` : `${n} items`}</small>`;
    return `<p>${msg}</p>${bar}`;
  },
};
