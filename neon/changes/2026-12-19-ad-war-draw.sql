-- Ad War draw: the absurd products, and the zone each one went to in the random draw on the live screen.
-- Only the server reads and writes it (no grant to app_user), after checking that the person runs Ad War.
create table if not exists public.ad_war_ideas (
  id uuid primary key default gen_random_uuid(),
  position integer not null,
  idea text not null check (length(idea) between 1 and 120),
  zone text unique check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02', 'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  drawn_at timestamptz,
  check ((zone is null) = (drawn_at is null))
);
alter table public.ad_war_ideas enable row level security;

-- Eight to start with. The event heads can change them on the desk before the draw.
insert into public.ad_war_ideas (position, idea)
select n, idea from (values
  (1, 'Waterproof tea bags'),
  (2, 'A solar-powered torch'),
  (3, 'An inflatable dartboard'),
  (4, 'A silent alarm clock'),
  (5, 'A chocolate teapot'),
  (6, 'An umbrella with air holes'),
  (7, 'Glow-in-the-dark sunglasses'),
  (8, 'A fork for drinking soup')
) v(n, idea)
where not exists (select 1 from public.ad_war_ideas);
