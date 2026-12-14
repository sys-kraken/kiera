-- Damage / loss reports from customers (report.html), read and handled in the admin page.
create table if not exists public.reports (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  order_ref    text not null check (char_length(order_ref) between 1 and 40),
  name         text not null check (char_length(name) between 1 and 120),
  email        text not null check (char_length(email) between 3 and 200),
  phone        text check (phone is null or char_length(phone) <= 40),
  issue        text not null check (issue in ('damaged', 'broken', 'lost', 'wrong', 'missing', 'other')),
  delivered_at timestamptz not null,           -- when tracking showed it delivered (customer's answer)
  details      text not null check (char_length(details) between 1 and 4000),
  photos       text[] not null default '{}' check (cardinality(photos) <= 4),
  status       text not null default 'new' check (status in ('new', 'reviewing', 'resolved', 'refunded', 'declined')),
  admin_note   text check (admin_note is null or char_length(admin_note) <= 2000)
);
alter table public.reports enable row level security;

-- Customers can only send a new report; they can't read, change or delete any.
revoke all on public.reports from anon, authenticated;
grant insert on public.reports to anon, authenticated;
grant select, update (status, admin_note), delete on public.reports to authenticated;

drop policy if exists "shop sends reports" on public.reports;
create policy "shop sends reports" on public.reports for insert to anon, authenticated
  with check (status = 'new' and admin_note is null);
drop policy if exists "admins read reports" on public.reports;
create policy "admins read reports" on public.reports for select to authenticated using (public.is_admin());
drop policy if exists "admins update reports" on public.reports;
create policy "admins update reports" on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete reports" on public.reports;
create policy "admins delete reports" on public.reports for delete to authenticated using (public.is_admin());

-- Report photos: private bucket. Customers may upload into <report id>/..., only admins can view or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "shop uploads report photos" on storage.objects;
create policy "shop uploads report photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'report-photos'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9]\.jpg$');
drop policy if exists "admins view report photos" on storage.objects;
create policy "admins view report photos" on storage.objects for select to authenticated
  using (bucket_id = 'report-photos' and public.is_admin());
drop policy if exists "admins delete report photos" on storage.objects;
create policy "admins delete report photos" on storage.objects for delete to authenticated
  using (bucket_id = 'report-photos' and public.is_admin());
