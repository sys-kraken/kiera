-- Orders are paid when placed, then Kiera marks them delivered, cancelled or refunded.
-- Each step keeps its date so the dashboard can show a timeline and the 24-hour report window.

alter table public.orders
  add column if not exists paid_at      timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists refunded_at  timestamptz;

alter table public.orders drop constraint if exists orders_status_check;
update public.orders set status = 'paid' where status in ('new', 'confirmed', 'shipped');
update public.orders set paid_at = created_at where paid_at is null;
update public.orders set delivered_at = now() where status = 'delivered' and delivered_at is null;
update public.orders set cancelled_at = now() where status = 'cancelled' and cancelled_at is null;
update public.orders set refunded_at  = now() where status = 'refunded'  and refunded_at  is null;
alter table public.orders alter column status set default 'paid';
alter table public.orders add constraint orders_status_check check (status in ('paid', 'delivered', 'cancelled', 'refunded'));

-- Orders check and take stock when placed.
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
  new.items := fixed; new.total := sum; new.status := 'paid'; new.created_at := now();
  new.paid_at := now(); new.delivered_at := null; new.cancelled_at := null; new.refunded_at := null;
  return new;
end $$;

drop policy if exists "shop places orders" on public.orders;
create policy "shop places orders" on public.orders for insert to anon, authenticated with check (status = 'paid');

-- Kiera can set the delivered time from tracking (never in the future, never before the order).
grant update (status, delivered_at) on public.orders to authenticated;

-- Stamp the date whenever the status changes. Going back to paid clears the later steps.
create or replace function public.stamp_order() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'delivered' and old.status = 'delivered' and new.delivered_at is distinct from old.delivered_at then
    new.delivered_at := least(greatest(coalesce(new.delivered_at, now()), old.created_at), now());
  elsif new.status is distinct from old.status then
    case new.status
      when 'delivered' then
        if new.delivered_at is null or new.delivered_at is not distinct from old.delivered_at then new.delivered_at := now(); end if;
        new.delivered_at := least(greatest(new.delivered_at, old.created_at), now());
      when 'cancelled' then new.cancelled_at := now();
      when 'refunded'  then new.refunded_at  := now();
      else new.delivered_at := null; new.cancelled_at := null; new.refunded_at := null;
    end case;
  else
    new.delivered_at := old.delivered_at;
  end if;
  return new;
end $$;

drop trigger if exists stamp_order on public.orders;
create trigger stamp_order before update of status, delivered_at on public.orders
for each row execute function public.stamp_order();
