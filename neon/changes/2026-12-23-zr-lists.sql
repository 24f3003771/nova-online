-- The page where Zonal Representatives fill in their lists (/zr), opened with the code of their zone.
-- What they save waits here until a website admin presses Populate Data (Admin > ZR lists), which puts it in entries.
begin;
create table if not exists public.zr_codes (
  zone text primary key check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
    'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  -- Such as NZ1-7K4P-M9QX. A new one shuts out everybody who came in with the old one.
  code text not null unique,
  made_by text,
  made_at timestamptz not null default now()
);
create table if not exists public.zr_lists (
  event_id uuid not null references public.events(id) on delete cascade,
  zone text not null references public.zr_codes(zone),
  -- [{"id": uuid, "name": "Bulls", "people": [{"name", "email", "phone", "batch", "leader", "details": {}}]}]
  -- The id of a team becomes the id of its entry, so a team that changes its name stays the same team.
  teams jsonb not null default '[]' check (jsonb_typeof(teams) = 'array'),
  version integer not null default 1,
  saved_at timestamptz not null default now(),
  -- The version that is in entries now, and the entries it made
  populated_version integer,
  populated_ids uuid[] not null default '{}',
  populated_at timestamptz,
  primary key (event_id, zone)
);
-- Only the server reads and writes these (no grant to app_user)
alter table public.zr_codes enable row level security;
alter table public.zr_lists enable row level security;
commit;
