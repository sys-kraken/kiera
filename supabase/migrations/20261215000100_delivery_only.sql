-- Delivery only: pickup is no longer offered, so every order is delivery with the 8% fee.
alter table public.orders drop constraint if exists orders_fulfilment_check;
alter table public.orders add constraint orders_fulfilment_check check (fulfilment = 'delivery');

create or replace function public.price_order() returns trigger
language plpgsql security definer set search_path = public as $fn$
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
  new.fulfilment := 'delivery';
  new.delivery_fee := round(sum * 0.08, 2);
  new.items := fixed; new.total := sum + new.delivery_fee; new.status := 'paid'; new.created_at := now();
  new.paid_at := now(); new.delivered_at := null; new.cancelled_at := null; new.refunded_at := null;
  return new;
end $fn$;
