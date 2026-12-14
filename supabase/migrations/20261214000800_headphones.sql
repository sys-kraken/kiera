-- Kiera also sells headphones: a new product type, and the AirPods Max colours she has.
-- They start hidden with no stock and no price; set price and stock in admin, then tick "In shop".
alter table public.products drop constraint if exists products_type_check;
alter table public.products add constraint products_type_check check (type in ('bottle', 'set', 'headphones'));

insert into public.products (brand, name, size, price, img, type, active, stock, sort)
select v.brand, v.name, v.size, 0, v.img, 'headphones', false, 0, v.sort
from (values
  ('Apple', 'AirPods Max, Midnight', 'Over-ear', 'airpods-max-midnight', 1000),
  ('Apple', 'AirPods Max, Purple',   'Over-ear', 'airpods-max-purple',   1010),
  ('Apple', 'AirPods Max, Orange',   'Over-ear', 'airpods-max-orange',   1020),
  ('Apple', 'AirPods Max, Pink',     'Over-ear', 'airpods-max-pink',     1030),
  ('Apple', 'AirPods Max, Silver',   'Over-ear', 'airpods-max-silver',   1040)
) as v(brand, name, size, img, sort)
where not exists (select 1 from public.products p where p.img = v.img);
