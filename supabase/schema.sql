-- Run in Supabase SQL Editor. Safe to re-run; adds the photo gallery column if needed.
create table if not exists public.vehicles (
  id text primary key,
  year integer not null check (year between 1900 and 2100),
  make text not null,
  model text not null,
  trim text not null default '',
  price numeric not null default 0 check (price >= 0),
  mileage integer not null default 0 check (mileage >= 0),
  type text not null default 'Other',
  color text not null default '',
  transmission text not null default '',
  drivetrain text not null default '',
  fuel text not null default '',
  stock text,
  vin text,
  image text,
  image_urls text[] not null default '{}',
  description text not null default '',
  featured boolean not null default false,
  sold boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.vehicles add column if not exists image_urls text[] not null default '{}';
alter table public.vehicles add column if not exists vin text;

alter table public.vehicles enable row level security;
drop policy if exists "Public can view vehicles" on public.vehicles;
create policy "Public can view vehicles" on public.vehicles for select to anon, authenticated using (true);
drop policy if exists "Staff can insert vehicles" on public.vehicles;
create policy "Staff can insert vehicles" on public.vehicles for insert to authenticated with check (auth.uid() is not null);
drop policy if exists "Staff can update vehicles" on public.vehicles;
create policy "Staff can update vehicles" on public.vehicles for update to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);
drop policy if exists "Staff can delete vehicles" on public.vehicles;
create policy "Staff can delete vehicles" on public.vehicles for delete to authenticated using (auth.uid() is not null);
grant select on public.vehicles to anon, authenticated;
grant insert, update, delete on public.vehicles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inventory-photos', 'inventory-photos', true, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Public can view inventory photos" on storage.objects;
create policy "Public can view inventory photos" on storage.objects for select to anon, authenticated using (bucket_id='inventory-photos');
drop policy if exists "Staff can upload inventory photos" on storage.objects;
create policy "Staff can upload inventory photos" on storage.objects for insert to authenticated with check (bucket_id='inventory-photos' and auth.uid() is not null);
drop policy if exists "Staff can update inventory photos" on storage.objects;
create policy "Staff can update inventory photos" on storage.objects for update to authenticated using (bucket_id='inventory-photos' and auth.uid() is not null) with check (bucket_id='inventory-photos' and auth.uid() is not null);
drop policy if exists "Staff can delete inventory photos" on storage.objects;
create policy "Staff can delete inventory photos" on storage.objects for delete to authenticated using (bucket_id='inventory-photos' and auth.uid() is not null);
-- Enable realtime for public homepage refreshes, if it is not already enabled.
do $$ begin alter publication supabase_realtime add table public.vehicles; exception when duplicate_object then null; end $$;
