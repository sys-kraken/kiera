-- Admin access, stock tracking and product image storage.

-- ---------- admins ----------
create table if not exists public.admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;  -- no policies: only is_admin() reads it

insert into public.admins (email) values ('nzeus624@gmail.com'), ('makieraalston@gmail.com')
on conflict do nothing;

-- True only for a signed-in user whose confirmed email is on the admin list.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from auth.users u join public.admins a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- stock ----------
alter table public.products add column if not exists stock int not null default 1 check (stock >= 0);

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
  new.items := fixed; new.total := sum; new.status := 'new'; new.created_at := now();
  return new;
end $$;

-- Cancelling, refunding or deleting an order puts its bottles back in stock.
create or replace function public.restock_order() returns trigger
language plpgsql security definer set search_path = public as $$
declare it jsonb; sign int := 0;
begin
  if tg_op = 'DELETE' then
    if old.status not in ('cancelled', 'refunded') then sign := 1; end if;
  elsif new.status in ('cancelled', 'refunded') and old.status not in ('cancelled', 'refunded') then sign := 1;
  elsif old.status in ('cancelled', 'refunded') and new.status not in ('cancelled', 'refunded') then sign := -1;
  end if;
  if sign <> 0 then
    for it in select * from jsonb_array_elements(coalesce(old.items, '[]')) loop
      update products set stock = greatest(0, stock + sign * (it->>'qty')::int) where id = (it->>'product_id')::bigint;
    end loop;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists restock_order on public.orders;
create trigger restock_order after update of status or delete on public.orders
for each row execute function public.restock_order();

-- Admins can't rewrite what a customer ordered, only its status.
revoke update on public.orders from anon, authenticated;
grant update (status) on public.orders to authenticated;

-- ---------- admin permissions ----------
grant select, insert, update, delete on public.products to authenticated;
grant select, delete on public.orders to authenticated;
grant select, update, delete on public.reviews to authenticated;

drop policy if exists "admins manage products" on public.products;
create policy "admins manage products" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "admins update orders" on public.orders;
create policy "admins update orders" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete orders" on public.orders;
create policy "admins delete orders" on public.orders for delete to authenticated using (public.is_admin());

drop policy if exists "admins manage reviews" on public.reviews;
create policy "admins manage reviews" on public.reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- product photos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "admins upload product images" on storage.objects;
create policy "admins upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins change product images" on storage.objects;
create policy "admins change product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins delete product images" on storage.objects;
create policy "admins delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
