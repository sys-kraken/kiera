-- More photos per product. img stays the main photo (cards, bag, receipts);
-- images holds the extra photos shown in the product window, in order.
alter table public.products
  add column if not exists images text[] not null default '{}';

alter table public.products drop constraint if exists products_images_max;
alter table public.products add constraint products_images_max check (coalesce(array_length(images, 1), 0) <= 7);
