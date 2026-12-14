-- A switch for who may register, events that run over more than one day, and the categories of the nine events.
-- Nobody loses access: everyone who is registered today is on the allowed list already.
begin;

create table public.site_settings (
  one_row boolean primary key default true check (one_row),
  -- true: only people on the allowed list can register. false: anyone with an IIMB email can.
  allowed_list_only boolean not null default false,
  updated_by text,
  updated_at timestamptz not null default now()
);
insert into public.site_settings default values;
-- No grant to app_user: only the server reads and writes it, after checking who is asking.
alter table public.site_settings enable row level security;

-- While registration is open, people join the allowed list as they register. So the list always holds everyone who may
-- log in: taking someone off it locks them out, and switching the list on keeps everyone who is already in.
create or replace function public.finish_signup(uid uuid, login_email text) returns void language plpgsql as $$
declare s public.signups; a public.allowed_emails;
begin
  select * into s from public.signups where email = lower(login_email);
  if not found then return; end if;
  if not (select allowed_list_only from public.site_settings) then
    insert into public.allowed_emails (email) values (s.email) on conflict (email) do nothing;
  end if;
  select * into a from public.allowed_emails where email = s.email;
  if not found then raise exception 'This email is not on the allowed list'; end if;
  insert into public.users (id, full_name, email, phone, pincode, state, city, batch, zone, type_id, role_id)
  values (uid, s.profile->>'fullName', s.email, s.profile->>'phone', s.profile->>'pincode', s.profile->>'state',
    s.profile->>'city', s.profile->>'batch', s.profile->>'zone',
    (select id from public.user_types where name = coalesce(s.profile->>'userType', 'iimb_student')),
    (select id from public.user_roles where name = a.starting_role))
  on conflict (id) do nothing;
  delete from public.signups where email = s.email;
end $$;

-- The last day, for events that run over more than one. start_time is on the first day, end_time on the last.
alter table public.events add column end_date date;
alter table public.events add constraint events_end_after_start check (
  (end_date is null or (event_date is not null and end_date > event_date))
  and (end_date is not null or start_time is null or end_time is null or end_time > start_time));
create unique index events_title_once on public.events (lower(btrim(title)));

update public.categories set title = 'Creative and Speaking' where title = 'Cultural';
update public.categories set title = 'Technology' where title = 'Technical';
update public.categories set title = 'Games' where title = 'Sports';
update public.categories set title = 'Business' where title = 'Fun';
update public.categories set status = 'inactive' where title = 'Other';

commit;
