-- Run once in Supabase SQL Editor to add VIN numbers to vehicle listings.
alter table public.vehicles add column if not exists vin text;
