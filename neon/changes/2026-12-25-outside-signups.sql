-- Students who signed up on a list of their Zonal Representative instead of the website, only to count unique students (Admin > Interest).
-- Only the server reads it (no grant to app_user). The names are not in this file, because the code is public.
create table if not exists public.outside_signups (
  id uuid primary key default gen_random_uuid(),
  -- Such as "West Zone 1 list". A new version of a list replaces the lines with its name.
  source text not null check (length(source) between 1 and 60),
  full_name text not null check (length(full_name) between 1 and 120),
  -- Two when the login email is written another way. Empty when the list has none.
  emails text[] not null default '{}',
  phone text not null default '',
  roll text not null default '',
  zone text not null check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
    'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  batch text not null check (batch in ('Batch 1', 'Batch 2', 'Batch 3'))
);
alter table public.outside_signups enable row level security;
