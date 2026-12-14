-- Real payments are on: orders can only be saved by the "paypal" edge function after PayPal
-- takes the money. The browser can no longer save an order (marked paid) on its own.
revoke insert on public.orders from anon, authenticated;
drop policy if exists "shop places orders" on public.orders;
