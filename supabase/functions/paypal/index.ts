// Divine Essentials payments with PayPal (PayPal, card, Apple Pay).
//   POST { action: 'create', items }                      -> { id }        PayPal order for the bag
//   POST { action: 'capture', orderID, items, customer }  -> { order, total }
// Prices and the 8% delivery fee come from the database, never the browser.
// The order is only saved after PayPal says the money was taken; if saving fails
// (an item sold out in the meantime) the payment is refunded straight away.
// Secrets (Supabase > Edge Functions > Secrets): PAYPAL_CLIENT_ID, PAYPAL_SECRET, PAYPAL_ENV (sandbox | live).
import { createClient } from 'npm:@supabase/supabase-js@2';

const LIVE = Deno.env.get('PAYPAL_ENV') === 'live';
const API = LIVE ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
const CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID') ?? '';
const SECRET = Deno.env.get('PAYPAL_SECRET') ?? '';
const FEE_PERCENT = 8; // also in the database (price_order) and checkout.js

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// A message that is safe and useful to show the customer
class Say extends Error {}

/* ---------- PayPal API ---------- */
let tok: { value: string; until: number } | null = null;
async function token() {
  if (tok && tok.until > Date.now()) return tok.value;
  const r = await fetch(API + '/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(CLIENT_ID + ':' + SECRET), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('PayPal sign-in failed: ' + r.status);
  const j = await r.json();
  tok = { value: j.access_token, until: Date.now() + (j.expires_in - 60) * 1000 };
  return tok.value;
}
async function paypal(path: string, init: { method?: string; body?: unknown; requestId?: string } = {}) {
  const r = await fetch(API + path, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: 'Bearer ' + (await token()),
      'Content-Type': 'application/json',
      ...(init.requestId && { 'PayPal-Request-Id': init.requestId }),
    },
    ...(init.body !== undefined && { body: JSON.stringify(init.body) }),
  });
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}
const refund = (captureId: string) =>
  paypal(`/v2/payments/captures/${captureId}/refund`, { method: 'POST', body: {}, requestId: 'refund-' + captureId });

/* ---------- pricing ---------- */
const cents = (n: number | string) => Math.round(Number(n) * 100);
const usd = (c: number) => ({ currency_code: 'USD', value: (c / 100).toFixed(2) });

type Item = { product_id: number; qty: number; scent: string };
async function priceBag(raw: unknown) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 50) throw new Say('Your bag is empty.');
  const items: Item[] = raw.map((i: any) => ({
    product_id: Number(i?.product_id),
    qty: Math.max(1, Math.min(20, parseInt(i?.qty) || 1)),
    scent: String(i?.scent ?? '').slice(0, 200),
  }));
  const ids = [...new Set(items.map(i => i.product_id))];
  if (ids.some(id => !Number.isInteger(id))) throw new Say('Something in your bag is not available. Please refresh the page.');
  const [prod, tiers] = await Promise.all([
    db.from('products').select('id, brand, name, price, stock, active, type').in('id', ids),
    db.from('price_tiers').select('min_qty, type, price'),
  ]);
  if (prod.error) throw prod.error;
  if (tiers.error) throw tiers.error;
  const byId = new Map(prod.data.map(p => [p.id, p]));
  // Bundle price: every item is priced for the bag's total number of items (same rule as price_order)
  const n = items.reduce((a, i) => a + i.qty, 0);
  const unit = (p: any) => {
    const t = tiers.data.filter(t => t.type === p.type && t.min_qty <= n).sort((a, b) => b.min_qty - a.min_qty)[0];
    return Math.min(cents(p.price), t ? cents(t.price) : Infinity);
  };
  const need = new Map<number, number>();
  const unitOf = new Map<number, number>();
  let sub = 0;
  for (const i of items) {
    const p = byId.get(i.product_id);
    if (!p || !p.active) throw new Say('An item in your bag just sold out. Please remove it and try again.');
    need.set(p.id, (need.get(p.id) ?? 0) + i.qty);
    unitOf.set(p.id, unit(p));
    sub += unit(p) * i.qty;
  }
  for (const [id, q] of need) {
    const p = byId.get(id)!;
    if (p.stock != null && p.stock < q) throw new Say(`Only ${p.stock} left of ${p.brand} ${p.name}. Please lower the quantity and try again.`);
  }
  // Same rounding as the database: round(sum * 0.08, 2), halves away from zero
  const fee = Math.round((sub * FEE_PERCENT) / 100);
  return { items, byId, unitOf, sub, fee, total: sub + fee };
}

/* ---------- create: a PayPal order for exactly what the database says the bag costs ---------- */
async function create(body: any) {
  const bag = await priceBag(body.items);
  const r = await paypal('/v2/checkout/orders', {
    method: 'POST',
    requestId: crypto.randomUUID(),
    body: {
      intent: 'CAPTURE',
      purchase_units: [{
        description: 'Divine Essentials order',
        amount: { ...usd(bag.total), breakdown: { item_total: usd(bag.sub), shipping: usd(bag.fee) } },
        items: bag.items.map(i => {
          const p = bag.byId.get(i.product_id)!;
          return { name: `${p.brand} ${p.name}`.slice(0, 127), quantity: String(i.qty), unit_amount: usd(bag.unitOf.get(p.id)!), category: 'PHYSICAL_GOODS' };
        }),
      }],
      // The address is taken on the checkout page, so PayPal doesn't ask for one
      application_context: { brand_name: 'Divine Essentials', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' },
    },
  });
  if (!r.ok) throw new Error('PayPal create failed: ' + JSON.stringify(r.body));
  return reply({ id: r.body.id });
}

/* ---------- capture: take the money, then save the order ---------- */
const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

async function capture(body: any) {
  const orderID = text(body.orderID, 64);
  if (!/^[A-Z0-9]{5,64}$/.test(orderID)) throw new Say('Payment not found. Please try again.');

  // Already saved (a retry after a dropped connection): answer with the same order
  const done = await db.from('orders').select('id, total').eq('paypal_order_id', orderID).maybeSingle();
  if (done.data) return reply({ order: done.data.id, total: +done.data.total });

  const c = body.customer ?? {};
  const customer = {
    name: text(c.name, 120), contact: text(c.phone, 200), email: text(c.email, 200) || null,
    address: text(c.address, 500), note: text(c.note, 1000) || null,
  };
  if (!customer.name || !customer.contact || !customer.address || c.agreed !== true) throw new Say('Please fill in your details and agree to the policy.');

  // Check the bag again (price and stock) before any money moves
  const bag = await priceBag(body.items);
  const order = await paypal(`/v2/checkout/orders/${orderID}`);
  const amount = order.body?.purchase_units?.[0]?.amount;
  if (!order.ok) throw new Say('Payment not found. Please try again.');
  if (amount?.currency_code !== 'USD' || cents(amount.value) !== bag.total) throw new Say('Your bag changed. Please refresh the page and try again.');

  let cap = await paypal(`/v2/checkout/orders/${orderID}/capture`, { method: 'POST', requestId: 'capture-' + orderID });
  const issue = cap.body?.details?.[0]?.issue;
  if (!cap.ok && issue === 'INSTRUMENT_DECLINED') return reply({ declined: true }, 402);
  if (!cap.ok && issue === 'ORDER_ALREADY_CAPTURED') cap = await paypal(`/v2/checkout/orders/${orderID}`);
  else if (!cap.ok) throw new Error('PayPal capture failed: ' + JSON.stringify(cap.body));

  const payment = cap.body?.purchase_units?.[0]?.payments?.captures?.[0];
  if (!payment || !['COMPLETED', 'PENDING'].includes(payment.status)) throw new Say('Your payment was not completed. Please try another way to pay.');
  if (cents(payment.amount?.value) !== bag.total) {
    if (payment.status === 'COMPLETED') await refund(payment.id);
    throw new Say('Your payment did not match your bag, so it was refunded. Please refresh the page and try again.');
  }
  if (payment.status === 'PENDING') customer.note = [customer.note, `[PayPal payment pending: ${payment.status_details?.reason ?? 'check PayPal'}]`].filter(Boolean).join('\n');

  const id = crypto.randomUUID();
  const saved = await db.from('orders').insert({
    id, ...customer, agreed: true, total: bag.total / 100,
    items: bag.items, paypal_order_id: orderID, payment_id: payment.id,
  });
  if (saved.error) {
    // Two tabs racing on the same payment: the other one saved it
    if (saved.error.code === '23505') {
      const again = await db.from('orders').select('id, total').eq('paypal_order_id', orderID).maybeSingle();
      if (again.data) return reply({ order: again.data.id, total: +again.data.total });
    }
    console.error('Order not saved, refunding', orderID, saved.error);
    if (payment.status === 'COMPLETED') await refund(payment.id);
    const soldOut = /Only \d+ left of [^"]+|is not available/.exec(saved.error.message ?? '');
    throw new Say(soldOut
      ? 'An item in your bag sold out while you were paying, so your payment was refunded. Please check your bag and try again.'
      : 'Your order could not be saved, so your payment was refunded. Please try again.');
  }
  return reply({ order: id, total: bag.total / 100 });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'Not found' }, 404);
  if (!CLIENT_ID || !SECRET) return reply({ error: 'Payments are not set up yet.' }, 503);
  try {
    const body = await req.json();
    if (body?.action === 'create') return await create(body);
    if (body?.action === 'capture') return await capture(body);
    return reply({ error: 'Not found' }, 404);
  } catch (e) {
    if (e instanceof Say) return reply({ error: e.message }, 400);
    console.error(e);
    return reply({ error: 'Payment could not be completed. Please try again.' }, 500);
  }
});
