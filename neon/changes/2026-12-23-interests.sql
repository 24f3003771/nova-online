-- "Express your interest" on an event: a student leaves their name, and the team shares the list with the ZR of the zone.
-- It is not a registration. The final names still come from the ZR lists.
begin;
create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null check (length(full_name) between 2 and 80),
  email text not null check (email = lower(btrim(email)) and length(email) <= 120 and email ~ '^[a-z0-9][a-z0-9._+-]*@(iimbx\.)?iimb\.ac\.in$'),
  -- With the country code, such as +919812345678. Empty when they left it out.
  phone text not null default '' check (phone = '' or phone ~ '^\+91[6-9][0-9]{9}$' or (phone ~ '^\+[1-9][0-9]{7,14}$' and phone !~ '^\+91')),
  zone text not null check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
    'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  batch text not null check (batch in ('Batch 1', 'Batch 2', 'Batch 3')),
  created_at timestamptz not null default now(),
  unique (event_id, email)
);
-- Only the server reads and writes this (no grant to app_user)
alter table public.interests enable row level security;
commit;
