-- PayPal payments. The "paypal" edge function checks the price, takes the payment,
-- then saves the order with the PayPal ids so Kiera can match it in PayPal.

alter table public.orders add column if not exists paypal_order_id text unique;
alter table public.orders add column if not exists payment_id text;

-- The browser may only fill in the customer's own fields, never the PayPal ids.
-- (The edge function saves orders with the service role, which isn't limited by this.)
revoke insert on public.orders from anon, authenticated;
grant insert (id, name, contact, email, address, note, agreed, items, total, fulfilment)
  on public.orders to anon, authenticated;
