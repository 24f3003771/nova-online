-- Points for every event, who won them, and for which zone. Adds only: nothing that is already there changes.
begin;

-- {100,60,30}: 100 for the winner, 60 for the first runner-up, 30 for the second. Empty: the event gives no points.
alter table public.events add column rank_points int[] not null default '{}'
  constraint events_rank_points_ok check (cardinality(rank_points) <= 10 and 0 < all (rank_points) and 10000 >= all (rank_points) and array_position(rank_points, null) is null);

alter table public.users add constraint users_zone_known check (zone is null or zone in ('', 'NORTH ZONE 01', 'NORTH ZONE 02',
  'SOUTH ZONE 01', 'SOUTH ZONE 02', 'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE'));

-- Name, batch and zone are copied here, so a win stays as it was when a team breaks up or someone edits their profile.
-- The points are not: they always come from events.rank_points.
create table public.event_winners (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  rank int not null check (rank between 1 and 10),
  zone text not null check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
    'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  winner_name text not null,
  batch text,
  members text[] not null default '{}',
  team_id uuid references public.teams(id) on delete set null,
  user_id uuid references public.users(id) on delete set null,
  awarded_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (event_id, rank),
  unique (event_id, team_id),
  unique (event_id, user_id)
);
create index on public.event_winners (team_id);
create index on public.event_winners (user_id);
-- No grant to app_user: only the server reads and writes it, after checking who is asking.
alter table public.event_winners enable row level security;

-- A rank that already has a winner cannot be taken out of the event.
create function public.guard_rank_points() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.event_winners w where w.event_id = new.id and w.rank > cardinality(new.rank_points)) then
    raise exception 'That rank already has a winner. Remove the winner first, then take the rank away.';
  end if;
  return new;
end $$;
create trigger events_rank_guard before update of rank_points on public.events for each row execute function public.guard_rank_points();

commit;
