-- Bundle prices: with 5+ items in an order (any mix) every item gets a lower price, and lower again at 10+.
-- The site reads this table to show the deal; price_order uses it to set what is charged.

create table if not exists public.price_tiers (
  min_qty int not null check (min_qty > 1),
  type    text not null check (type in ('bottle', 'set', 'headphones')),
  price   numeric(10,2) not null check (price > 0),
  primary key (min_qty, type)
);
alter table public.price_tiers enable row level security;
drop policy if exists "shop reads price tiers" on public.price_tiers;
create policy "shop reads price tiers" on public.price_tiers for select to anon, authenticated using (true);
grant select on public.price_tiers to anon, authenticated;

insert into public.price_tiers (min_qty, type, price) values
  (5,  'bottle', 55), (5,  'set', 115), (5,  'headphones', 180),
  (10, 'bottle', 45), (10, 'set', 95),  (10, 'headphones', 170)
on conflict (min_qty, type) do update set price = excluded.price;

-- Same as before (stock check, 8% delivery fee), but each item is priced at the bundle price
-- for the order's total number of items. Items keep their normal price as list_price.
create or replace function public.price_order() returns trigger
language plpgsql security definer set search_path = public as $fn$
declare it jsonb; p record; fixed jsonb := '[]'; sum numeric := 0; q int; n int; tp numeric; unit numeric;
begin
  select coalesce(sum(greatest(1, least(20, coalesce((x->>'qty')::int, 1)))), 0) into n
    from jsonb_array_elements(new.items) x;
  for it in select * from jsonb_array_elements(new.items) loop
    select * into p from products where id = (it->>'product_id')::bigint and active for update;
    if not found then raise exception 'Product % is not available', it->>'product_id'; end if;
    q := greatest(1, least(20, coalesce((it->>'qty')::int, 1)));
    if p.stock < q then
      raise exception 'Only % left of % %', p.stock, p.brand, p.name using errcode = 'P0001';
    end if;
    update products set stock = stock - q where id = p.id;
    select t.price into tp from price_tiers t where t.type = p.type and t.min_qty <= n order by t.min_qty desc limit 1;
    unit := least(p.price, coalesce(tp, p.price));
    fixed := fixed || jsonb_build_object('product_id', p.id, 'brand', p.brand, 'name', p.name, 'size', p.size,
      'price', unit, 'list_price', p.price, 'qty', q, 'scent', left(coalesce(it->>'scent', ''), 200));
    sum := sum + unit * q;
  end loop;
  new.fulfilment := 'delivery';
  new.delivery_fee := round(sum * 0.08, 2);
  new.items := fixed; new.total := sum + new.delivery_fee; new.status := 'paid'; new.created_at := now();
  new.paid_at := now(); new.delivered_at := null; new.cancelled_at := null; new.refunded_at := null;
  return new;
end $fn$;
