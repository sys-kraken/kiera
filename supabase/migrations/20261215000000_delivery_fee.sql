-- Delivery or pickup at checkout. Delivery adds an 8% fee on the items; pickup is free.
-- The fee, like the prices, is worked out here and never taken from the browser.

alter table public.orders add column if not exists fulfilment text not null default 'delivery';
alter table public.orders drop constraint if exists orders_fulfilment_check;
alter table public.orders add constraint orders_fulfilment_check check (fulfilment in ('delivery','pickup'));
alter table public.orders add column if not exists delivery_fee numeric(10,2) not null default 0;

create or replace function public.price_order() returns trigger
language plpgsql security definer set search_path = public as $$
declare it jsonb; p record; fixed jsonb := '[]'; sum numeric := 0; q int;
begin
  for it in select * from jsonb_array_elements(new.items) loop
    select * into p from products where id = (it->>'product_id')::bigint and active for update;
    if not found then raise exception 'Product % is not available', it->>'product_id'; end if;
    q := greatest(1, least(20, coalesce((it->>'qty')::int, 1)));
    if p.stock < q then
      raise exception 'Only % left of % %', p.stock, p.brand, p.name using errcode = 'P0001';
    end if;
    update products set stock = stock - q where id = p.id;
    fixed := fixed || jsonb_build_object('product_id', p.id, 'brand', p.brand, 'name', p.name, 'size', p.size,
      'price', p.price, 'qty', q, 'scent', left(coalesce(it->>'scent', ''), 200));
    sum := sum + p.price * q;
  end loop;
  if new.fulfilment = 'pickup' then
    new.delivery_fee := 0; new.address := 'Pickup';
  else
    new.delivery_fee := round(sum * 0.08, 2);
  end if;
  new.items := fixed; new.total := sum + new.delivery_fee; new.status := 'paid'; new.created_at := now();
  new.paid_at := now(); new.delivered_at := null; new.cancelled_at := null; new.refunded_at := null;
  return new;
end $$;
