-- An open event takes no registration: anyone joins on the day (Reverse Feud). The website shows no Register button, and the
-- database refuses a team or a registration for it.
alter table public.events add column if not exists open_entry boolean not null default false;

create or replace function public.refuse_open_entry(event uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from events where id = event and open_entry) then
    raise exception 'This event needs no registration. Just join it on the day.';
  end if;
end $$;

create or replace function public.guard_registration() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform refuse_open_entry(new.event_id);
  return new;
end $$;
drop trigger if exists registrations_open_entry on public.registrations;
create trigger registrations_open_entry before insert on public.registrations for each row execute function public.guard_registration();
drop trigger if exists teams_open_entry on public.teams;
create trigger teams_open_entry before insert on public.teams for each row execute function public.guard_registration();
