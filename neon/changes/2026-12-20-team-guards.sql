-- One team for each event, no joining after registration closes, and no team above its largest size.
-- The database checks it, because two people can press Join in the same second.
create or replace function public.guard_team() returns trigger language plpgsql security definer set search_path = public as $$
declare
  e events%rowtype;
begin
  new.complete_at := null;
  select * into e from events where id = new.event_id;
  if not e.is_active or e.deadline < now() then raise exception 'Registration for this event is closed.'; end if;
  if e.teams_per_zone is not null and not exists (select 1 from users where id = new.leader_id and zone <> '') then
    raise exception 'Choose your zone on your profile first. Teams of this event come from one zone.';
  end if;
  if exists (select 1 from team_members m join teams t on t.id = m.team_id where m.user_id = new.leader_id and t.event_id = new.event_id) then
    raise exception 'You are already in a team for this event.';
  end if;
  return new;
end $$;

create or replace function public.guard_team_zone() returns trigger language plpgsql security definer set search_path = public as $$
declare
  e events%rowtype;
  team_zone text;
  own_zone text;
begin
  select v.* into e from teams t join events v on v.id = t.event_id where t.id = new.team_id;
  if not found then return new; end if;
  if not e.is_active or e.deadline < now() then raise exception 'Registration for this event is closed.'; end if;

  -- One person, then one team at a time. The counts below are then true until this is saved.
  perform pg_advisory_xact_lock(hashtextextended(e.id::text || new.user_id::text, 0));
  perform 1 from teams where id = new.team_id for update;
  if exists (select 1 from team_members m join teams t on t.id = m.team_id where m.user_id = new.user_id and t.event_id = e.id) then
    raise exception 'Already in a team for this event.';
  end if;
  if (select count(*) from team_members where team_id = new.team_id) >= e.team_size_max then raise exception 'This team is already full.'; end if;

  if e.teams_per_zone is null then return new; end if;
  select l.zone into team_zone from teams t join users l on l.id = t.leader_id where t.id = new.team_id;
  select zone into own_zone from users where id = new.user_id;
  if coalesce(own_zone, '') = '' then raise exception 'Choose your zone on your profile first. Teams of this event come from one zone.'; end if;
  if own_zone is distinct from team_zone then raise exception 'This team is from another zone. In this event, everyone in a team must be from the same zone.'; end if;
  return new;
end $$;
