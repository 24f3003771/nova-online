-- Events where every team comes from one zone, and only the first few complete teams of a zone play (Big Bull).
begin;

-- Empty: teams can mix zones and there is no limit for a zone.
alter table public.events add column teams_per_zone int check (teams_per_zone between 1 and 20);
-- When the team reached its smallest allowed size. The earliest teams of a zone get its places.
alter table public.teams add column complete_at timestamptz;

-- The zone of such a team is the zone of its leader.
create function public.guard_team() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.complete_at := null;
  if exists (select 1 from events where id = new.event_id and teams_per_zone is not null)
    and not exists (select 1 from users where id = new.leader_id and zone <> '') then
    raise exception 'Choose your zone on your profile first. Teams of this event come from one zone.';
  end if;
  return new;
end $$;
create trigger teams_guard before insert on public.teams for each row execute function public.guard_team();

create function public.guard_team_zone() returns trigger language plpgsql security definer set search_path = public as $$
declare
  team_zone text;
  own_zone text;
begin
  select l.zone into team_zone from teams t join events e on e.id = t.event_id join users l on l.id = t.leader_id
    where t.id = new.team_id and e.teams_per_zone is not null;
  if not found then return new; end if;
  select zone into own_zone from users where id = new.user_id;
  if coalesce(own_zone, '') = '' then raise exception 'Choose your zone on your profile first. Teams of this event come from one zone.'; end if;
  if own_zone is distinct from team_zone then raise exception 'This team is from another zone. In this event, everyone in a team must be from the same zone.'; end if;
  return new;
end $$;
create trigger team_members_zone before insert on public.team_members for each row execute function public.guard_team_zone();

create function public.team_complete() returns trigger language plpgsql security definer set search_path = public as $$
declare
  team uuid := case when tg_op = 'DELETE' then old.team_id else new.team_id end;
begin
  update teams t set complete_at = case when x.enough then coalesce(t.complete_at, now()) end
    from (select (select count(*) from team_members where team_id = team) >= coalesce(e.team_size_min, 1) as enough
      from teams y join events e on e.id = y.event_id where y.id = team) x
    where t.id = team and (t.complete_at is not null) <> x.enough;
  return null;
end $$;
create trigger team_members_complete after insert or delete on public.team_members for each row execute function public.team_complete();

-- Changing zone while in such a team would leave a mixed team behind.
create function public.guard_zone_change() returns trigger language plpgsql security definer set search_path = public as $$
declare
  event_title text;
begin
  if new.zone is not distinct from old.zone then return new; end if;
  select e.title into event_title from team_members m join teams t on t.id = m.team_id join events e on e.id = t.event_id
    where m.user_id = new.id and e.teams_per_zone is not null limit 1;
  if found then raise exception 'You are in a % team, and its members must be from one zone. Leave the team first, then change your zone.', event_title; end if;
  return new;
end $$;
create trigger users_zone_guard before update of zone on public.users for each row execute function public.guard_zone_change();

commit;
