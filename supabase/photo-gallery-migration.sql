-- Run once in Supabase SQL Editor to enable up to 40 photos per vehicle.
-- Safe to re-run; does not delete existing listings or image URLs.
alter table public.vehicles add column if not exists image_urls text[] not null default '{}';
