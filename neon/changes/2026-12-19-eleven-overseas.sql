-- IPL Auction: at most 4 overseas players in the playing 11.
create or replace function public.auction_lineup(team uuid, eleven uuid[], cap uuid, vice uuid, who text, again boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  t auction_teams%rowtype;
begin
  if not exists (select 1 from auction_rules where id = 1 and closed_at is not null) then raise exception 'The bidding is not closed yet.'; end if;
  select * into t from auction_teams where id = team for update;
  if not found then raise exception 'That team is gone. Reload the page.'; end if;
  if t.chosen_by is not null and not again then raise exception '% already chose for this team. Ask the event heads to change it.', t.chosen_by; end if;
  if (select count(distinct x) from unnest(eleven) x) <> 11 or cardinality(eleven) <> 11 then raise exception 'Choose exactly 11 players.'; end if;
  if (select count(*) from auction_players where id = any(eleven) and team_id = team and status = 'sold') <> 11 then raise exception 'All 11 must be players this team bought. Reload the page.'; end if;
  if (select count(*) from auction_players where id = any(eleven) and overseas) > 4 then raise exception 'The playing 11 can have at most 4 overseas players.'; end if;
  if cap is null or vice is null or cap = vice or not cap = any(eleven) or not vice = any(eleven) then raise exception 'The captain and the vice captain must be two different players of the playing 11.'; end if;
  update auction_players set playing = (id = any(eleven)) where team_id = team;
  update auction_teams set captain = cap, vice_captain = vice, chosen_by = who, chosen_at = now() where id = team;
end $$;
