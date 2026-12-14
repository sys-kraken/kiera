-- Divine Essentials: products, orders and reviews with row-level security.
-- Applied with: npx supabase db push
-- The public site can only read what it should and cannot change prices, orders or reviews.

create extension if not exists pgcrypto;

-- ---------- products ----------
create table if not exists public.products (
  id         bigint generated always as identity primary key,
  brand      text not null,
  name       text not null,
  size       text not null,
  price      numeric(10,2) not null check (price >= 0),
  img        text,                          -- file name in images/ without .jpg
  type       text not null default 'bottle' check (type in ('bottle','set')),
  active     boolean not null default true, -- untick to hide from the shop
  sort       int not null default 100,      -- lower shows first
  created_at timestamptz not null default now()
);

-- ---------- orders ----------
create table if not exists public.orders (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status     text not null default 'new' check (status in ('new','confirmed','paid','shipped','delivered','cancelled','refunded')),
  name       text not null check (char_length(name) between 1 and 120),
  contact    text not null check (char_length(contact) between 1 and 200),
  email      text check (email is null or char_length(email) <= 200),
  address    text not null check (char_length(address) between 1 and 500),
  note       text check (note is null or char_length(note) <= 1000),
  agreed     boolean not null check (agreed),
  items      jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  total      numeric(10,2) not null default 0
);

-- Prices come from the products table, never from the browser.
create or replace function public.price_order() returns trigger
language plpgsql security definer set search_path = public as $$
declare it jsonb; p record; fixed jsonb := '[]'; sum numeric := 0; q int;
begin
  for it in select * from jsonb_array_elements(new.items) loop
    select * into p from products where id = (it->>'product_id')::bigint and active;
    if not found then raise exception 'Product % is not available', it->>'product_id'; end if;
    q := greatest(1, least(20, coalesce((it->>'qty')::int, 1)));
    fixed := fixed || jsonb_build_object('product_id', p.id, 'brand', p.brand, 'name', p.name, 'size', p.size,
      'price', p.price, 'qty', q, 'scent', left(coalesce(it->>'scent', ''), 200));
    sum := sum + p.price * q;
  end loop;
  new.items := fixed; new.total := sum; new.status := 'new'; new.created_at := now();
  return new;
end $$;
drop trigger if exists price_order on public.orders;
create trigger price_order before insert on public.orders for each row execute function public.price_order();

-- ---------- reviews ----------
create table if not exists public.reviews (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name       text not null check (char_length(name) between 1 and 80),
  rating     int not null check (rating between 1 and 5),
  bought     text check (bought is null or char_length(bought) <= 160),
  body       text not null check (char_length(body) between 1 and 2000),
  approved   boolean not null default false     -- tick in Table Editor to publish
);

-- ---------- security ----------
alter table public.products enable row level security;
alter table public.orders   enable row level security;
alter table public.reviews  enable row level security;

drop policy if exists "shop reads active products" on public.products;
create policy "shop reads active products" on public.products for select to anon, authenticated using (active);

drop policy if exists "shop places orders" on public.orders;
create policy "shop places orders" on public.orders for insert to anon, authenticated with check (status = 'new');
-- No select/update/delete policy: customers can't read anyone's orders. Kiera sees them in the dashboard.

drop policy if exists "shop reads approved reviews" on public.reviews;
create policy "shop reads approved reviews" on public.reviews for select to anon, authenticated using (approved);
drop policy if exists "shop sends reviews" on public.reviews;
create policy "shop sends reviews" on public.reviews for insert to anon, authenticated with check (not approved);

grant select on public.products to anon, authenticated;
grant insert on public.orders to anon, authenticated;
grant select, insert on public.reviews to anon, authenticated;
