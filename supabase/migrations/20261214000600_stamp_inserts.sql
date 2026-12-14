-- The shop can insert reports and reviews, and could send its own created_at.
-- A backdated report would look "within 24 hours", so the database sets the time itself.

create or replace function public.stamp_insert() returns trigger
language plpgsql set search_path = public as $$
begin
  new.created_at := now();
  return new;
end $$;

drop trigger if exists stamp_insert on public.reports;
create trigger stamp_insert before insert on public.reports
for each row execute function public.stamp_insert();

drop trigger if exists stamp_insert on public.reviews;
create trigger stamp_insert before insert on public.reviews
for each row execute function public.stamp_insert();

-- A report can't say it was delivered in the future.
create or replace function public.check_report() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.delivered_at > now() + interval '5 minutes' then
    raise exception 'Delivered time is in the future' using errcode = '22023';
  end if;
  return new;
end $$;

drop trigger if exists check_report on public.reports;
create trigger check_report before insert on public.reports
for each row execute function public.check_report();
