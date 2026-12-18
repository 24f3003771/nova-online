-- IPL Auction desk: the player pool, one franchise for each zone and the money they have left. Only the server reads and
-- writes these tables (no grant to app_user), after checking that the person may run the auction. Money is in lakh: ₹1 crore = 100.

create table if not exists public.auction_rules (
  id integer primary key default 1 check (id = 1),
  purse integer not null default 10000 check (purse > 0),
  min_squad integer not null default 12 check (min_squad between 1 and 40),
  max_squad integer not null default 15 check (max_squad between 1 and 40),
  max_overseas integer not null default 6 check (max_overseas between 0 and 40),
  -- Kept back for every place a team still needs to reach the smallest squad, so it can always finish its squad.
  reserve integer not null default 20 check (reserve >= 0),
  current_player uuid,
  -- After the last player, the players not sold come round again: round 2, 3 and so on.
  round integer not null default 1 check (round >= 1),
  started_at timestamptz,
  updated_at timestamptz not null default now(),
  check (min_squad <= max_squad)
);
insert into public.auction_rules (id) values (1) on conflict do nothing;

create table if not exists public.auction_teams (
  id uuid primary key default gen_random_uuid(),
  zone text not null unique,
  name text not null check (length(name) between 1 and 60),
  -- The Round 1 quiz bonus, added to the purse.
  bonus integer not null default 0 check (bonus between 0 and 100000)
);
insert into public.auction_teams (zone, name)
select z, initcap(lower(z)) from unnest(array['NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02', 'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE']) z
on conflict (zone) do nothing;

create table if not exists public.auction_players (
  id uuid primary key default gen_random_uuid(),
  position integer not null,
  name text not null check (length(name) between 1 and 80),
  role text not null default '' check (length(role) <= 40),
  country text not null default '' check (length(country) <= 40),
  overseas boolean not null default false,
  base_price integer not null default 20 check (base_price between 1 and 100000),
  -- Kept from the players and from anyone not running the auction.
  rating integer check (rating between 0 and 100),
  image_url text not null default '' check (length(image_url) <= 500),
  status text not null default 'waiting' check (status in ('waiting', 'sold', 'unsold')),
  team_id uuid references public.auction_teams(id),
  price integer check (price between 1 and 100000),
  sold_at timestamptz,
  check ((status = 'sold') = (team_id is not null and price is not null))
);
create index if not exists auction_players_team on public.auction_players (team_id);
create index if not exists auction_players_order on public.auction_players (position);

-- One sale. The team is locked first, so two sales to the same team cannot both spend the same money.
create or replace function public.auction_sell(player uuid, team uuid, amount integer) returns void language plpgsql security definer set search_path = public as $$
declare
  r auction_rules%rowtype;
  p auction_players%rowtype;
  t auction_teams%rowtype;
  squad integer;
  abroad integer;
  left_over integer;
  most integer;
begin
  select * into r from auction_rules where id = 1;
  select * into t from auction_teams where id = team for update;
  if not found then raise exception 'That team is gone. Reload the page.'; end if;
  select * into p from auction_players where id = player for update;
  if not found then raise exception 'That player is gone. Reload the page.'; end if;
  if p.status = 'sold' then raise exception '% is already sold.', p.name; end if;
  if amount is null or amount < p.base_price then raise exception 'The price is below the base price of %.', p.name; end if;
  select count(*), count(*) filter (where overseas), r.purse + t.bonus - coalesce(sum(price), 0)
    into squad, abroad, left_over from auction_players where team_id = team and status = 'sold';
  if squad >= r.max_squad then raise exception '% already has % players, the most a squad may have.', t.name, squad; end if;
  if p.overseas and abroad >= r.max_overseas then raise exception '% already has % overseas players.', t.name, abroad; end if;
  most := left_over - r.reserve * greatest(r.min_squad - squad - 1, 0);
  if amount > most then raise exception '% can bid at most % lakh, keeping money for the rest of its squad.', t.name, greatest(most, 0); end if;
  update auction_players set status = 'sold', team_id = team, price = amount, sold_at = now() where id = player;
end $$;
revoke execute on function public.auction_sell(uuid, uuid, integer) from public;
