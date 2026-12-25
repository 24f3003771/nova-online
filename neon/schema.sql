-- Nova Online 2026: full database for Neon.
-- Run once on an empty branch that already has Neon Auth switched on:
--   node scripts/neon-setup.mjs
-- The site talks to the database as one of two roles:
--   app_user      a visitor, signed in or not. Row level security below decides what they see.
--   neondb_owner  trusted server code only (createAdminClient). Bypasses row level security.

create role app_user nologin;
grant app_user to neondb_owner with set true, inherit false;
grant usage on schema public to app_user;

-- ───────── Tables ─────────
create table public.user_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text
);
insert into public.user_types (name, description) values
  ('iimb_student', 'Standard student participant'),
  ('iimb_faculty', 'Faculty or staff member');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  permissions_level int not null check (permissions_level between 1 and 5)
);
insert into public.user_roles (name, permissions_level) values
  ('student', 1), ('volunteer', 2), ('oc_team', 3), ('admin', 4), ('super_admin', 5);

create table public.users (
  id uuid primary key references neon_auth."user"(id) on delete cascade,
  full_name text not null,
  email text not null unique constraint users_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$' or email = 'admin@dbeos.in'),
  phone text, pincode text, state text, city text, batch text,
  zone text constraint users_zone_known check (zone is null or zone in ('', 'NORTH ZONE 01', 'NORTH ZONE 02',
    'SOUTH ZONE 01', 'SOUTH ZONE 02', 'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  type_id uuid references public.user_types(id),
  role_id uuid not null references public.user_roles(id),
  created_at timestamptz not null default now()
);

create table public.allowed_emails (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email))) constraint allowed_emails_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$' or email = 'admin@dbeos.in'),
  starting_role text not null default 'student' references public.user_roles(name),
  added_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- A filled-in form waiting for its emailed code. `ticket` ties it to the browser that filled it in.
create table public.signups (
  email text primary key,
  ticket uuid not null,
  profile jsonb not null,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  one_row boolean primary key default true check (one_row),
  -- true: only people on the allowed list can register. false: anyone with an IIMB email can.
  allowed_list_only boolean not null default false,
  -- false: students cannot log in or register; only the Nova team (level 2 and above) can log in.
  login_open boolean not null default true,
  updated_by text,
  updated_at timestamptz not null default now()
);
insert into public.site_settings default values;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.categories (title) values ('Business'), ('Creative and Speaking'), ('Games'), ('Technology');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  banner_url text,
  category_id uuid references public.categories(id) on delete set null,
  participation_type text not null default 'individual' check (participation_type in ('individual', 'team')),
  team_size_min int,
  team_size_max int,
  rulebook_url text,
  organizer_name text,
  organizer_contact text,
  group_join_link text,
  venue text,
  event_date date,
  -- The last day, for events that run over more than one. start_time is on the first day, end_time on the last.
  end_date date,
  start_time time,
  end_time time,
  deadline timestamptz,
  is_submission_based boolean not null default false,
  is_active boolean not null default true,
  -- {100,60,30}: 100 for the winner, 60 for the first runner-up, 30 for the second. Empty: the event gives no points.
  rank_points int[] not null default '{}' constraint events_rank_points_ok
    check (cardinality(rank_points) <= 10 and 0 < all (rank_points) and 10000 >= all (rank_points) and array_position(rank_points, null) is null),
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint events_end_after_start check (
    (end_date is null or (event_date is not null and end_date > event_date))
    and (end_date is not null or start_time is null or end_time is null or end_time > start_time))
);
create index on public.events (category_id);
create unique index events_title_once on public.events (lower(btrim(title)));

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  join_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  leader_id uuid not null references public.users(id) on delete cascade,
  is_open boolean not null default true,
  status text not null default 'active' check (status in ('active', 'dissolved')),
  created_at timestamptz not null default now()
);
create index on public.teams (event_id);
create index on public.teams (leader_id);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (team_id, user_id)
);
create index on public.team_members (user_id);

create table public.team_join_requests (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (team_id, user_id)
);
create index on public.team_join_requests (user_id);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  submission_link text,
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);
create index on public.registrations (event_id);
create index on public.registrations (team_id);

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

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  target_audience text,
  image_url text,
  posted_by uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Names only, so teammates and notice authors can be shown without opening up whole profiles.
create view public.user_names as select id, full_name from public.users;

-- ───────── Who is asking ─────────
create function public.my_id() returns uuid language sql stable as
  $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

create function public.my_level() returns int language sql stable security definer set search_path = public as
  $$ select coalesce((select r.permissions_level from users u join user_roles r on r.id = u.role_id where u.id = my_id()), 0) $$;

create function public.leads_team(t uuid) returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from teams where id = t and leader_id = my_id()) $$;

-- ───────── Triggers ─────────
create function public.touch_updated_at() returns trigger language plpgsql as
  $$ begin new.updated_at := now(); return new; end $$;
create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();
create trigger team_requests_touch before update on public.team_join_requests for each row execute function public.touch_updated_at();

-- Students may edit their own contact details. Only a super admin changes roles, only an admin changes the user type.
create function public.guard_user_update() returns trigger language plpgsql as $$
begin
  if current_user <> 'app_user' then return new; end if;
  if new.id <> old.id or new.email <> old.email then
    raise exception 'Email cannot be changed here';
  end if;
  if new.role_id is distinct from old.role_id and public.my_level() < 5 then
    raise exception 'Only a super admin can change roles';
  end if;
  if new.type_id is distinct from old.type_id and public.my_level() < 4 then
    raise exception 'Only an admin can change the user type';
  end if;
  return new;
end $$;
create trigger users_guard before update on public.users for each row execute function public.guard_user_update();

-- A rank that already has a winner cannot be taken out of the event.
create function public.guard_rank_points() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.event_winners w where w.event_id = new.id and w.rank > cardinality(new.rank_points)) then
    raise exception 'That rank already has a winner. Remove the winner first, then take the rank away.';
  end if;
  return new;
end $$;
create trigger events_rank_guard before update of rank_points on public.events for each row execute function public.guard_rank_points();

-- Called by the server once Neon Auth has confirmed the emailed code.
-- While registration is open, people join the allowed list as they register. So the list always holds everyone who may
-- log in: taking someone off it locks them out, and switching the list on keeps everyone who is already in.
create function public.finish_signup(uid uuid, login_email text) returns void language plpgsql as $$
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
revoke execute on function public.finish_signup(uuid, text) from public;

-- ───────── What app_user may touch ─────────
grant select on public.user_types, public.user_roles, public.user_names, public.categories, public.events, public.teams,
  public.team_members, public.team_join_requests, public.registrations, public.announcements, public.users,
  public.allowed_emails to app_user;
grant insert, update, delete on public.categories, public.events, public.announcements to app_user;
grant insert, delete on public.teams, public.team_members, public.registrations to app_user;
grant update (name, is_open) on public.teams to app_user;
grant update on public.users to app_user;
-- starting_role is left out on purpose: the allowed list must not be a way to hand out admin rights.
grant insert (email, added_by), update (email), delete on public.allowed_emails to app_user;

alter table public.user_types enable row level security;
alter table public.user_roles enable row level security;
alter table public.users enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.signups enable row level security;
-- No grant on it: only the server reads and writes it, after checking who is asking.
alter table public.site_settings enable row level security;
alter table public.categories enable row level security;
alter table public.events enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_join_requests enable row level security;
alter table public.registrations enable row level security;
alter table public.announcements enable row level security;
-- No grant on it either: only the server reads and writes winners, after checking who is asking.
alter table public.event_winners enable row level security;

create policy read_all on public.user_types for select to app_user using (true);
create policy read_all on public.user_roles for select to app_user using (true);

create policy read_self on public.users for select to app_user using (id = my_id() or (select my_level()) >= 4);
create policy read_requesters on public.users for select to app_user using (
  exists (select 1 from public.team_join_requests q where q.user_id = users.id and leads_team(q.team_id)));
create policy edit on public.users for update to app_user
  using (id = my_id() or (select my_level()) >= 4) with check (id = my_id() or (select my_level()) >= 4);

create policy manage on public.allowed_emails for all to app_user
  using ((select my_level()) >= 4) with check ((select my_level()) >= 4);

create policy read_all on public.categories for select to app_user using (true);
create policy manage on public.categories for all to app_user using ((select my_level()) >= 4) with check ((select my_level()) >= 4);

create policy read_active on public.events for select to app_user using (is_active or (select my_level()) >= 4);
create policy manage on public.events for all to app_user using ((select my_level()) >= 4) with check ((select my_level()) >= 4);

create policy read_signed_in on public.teams for select to app_user using (my_id() is not null);
create policy create_own on public.teams for insert to app_user with check (leader_id = my_id());
create policy lead on public.teams for update to app_user using (leader_id = my_id()) with check (leader_id = my_id());
create policy remove_own on public.teams for delete to app_user using (leader_id = my_id());

create policy read_signed_in on public.team_members for select to app_user using (my_id() is not null);
create policy join_open on public.team_members for insert to app_user with check (user_id = my_id() and exists (
  select 1 from public.teams t join public.events e on e.id = t.event_id
  where t.id = team_id and t.status = 'active' and (t.is_open or t.leader_id = my_id())
    and (e.team_size_max is null or (select count(*) from public.team_members m where m.team_id = t.id) < e.team_size_max)));
create policy leave_or_remove on public.team_members for delete to app_user using (user_id = my_id() or leads_team(team_id));

create policy read_own on public.team_join_requests for select to app_user
  using (user_id = my_id() or leads_team(team_id) or (select my_level()) >= 4);

create policy read_own on public.registrations for select to app_user
  using (user_id = my_id() or (team_id is not null and leads_team(team_id)) or (select my_level()) >= 4);
create policy join_event on public.registrations for insert to app_user with check (
  user_id = my_id()
  and exists (select 1 from public.events e where e.id = event_id and e.is_active and (e.deadline is null or e.deadline > now())
    and (e.participation_type = 'team') = (team_id is not null))
  and (team_id is null or exists (
    select 1 from public.team_members m join public.teams t on t.id = m.team_id
    where m.team_id = registrations.team_id and m.user_id = my_id() and t.event_id = registrations.event_id)));
create policy remove on public.registrations for delete to app_user
  using (user_id = my_id() or (team_id is not null and leads_team(team_id)) or (select my_level()) >= 4);

create policy read_signed_in on public.announcements for select to app_user using (my_id() is not null);
create policy manage on public.announcements for all to app_user using ((select my_level()) >= 4) with check ((select my_level()) >= 4);

-- ───────── Control room ─────────
-- The organising team. People are matched to their login by email, so they can be added before they register.
-- What they may do here has nothing to do with their role on the website:
--   view    sees everything except judging, changes only their own tasks
--   edit    runs their own team
--   manage  runs everything, people and permissions included
--   judging sees scores and entry codes. A switch of its own, whatever the level
create table public.crew (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text constraint crew_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$' and email = lower(email)),
  batch text,
  department text not null check (department in ('command', 'website', 'prize', 'social', 'events', 'operations', 'comms', 'judgement')),
  post text not null check (post in ('president', 'vp', 'head', 'assistant', 'member')),
  access text not null default 'view' check (access in ('view', 'edit', 'manage')),
  judging boolean not null default false,
  -- A short line on the team page, such as "UI and design"
  note text check (length(note) <= 120),
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  -- The firewall. Holds even if someone edits the table by hand.
  constraint crew_prize_never_judges check (department <> 'prize' or (not judging and access <> 'manage'))
);
create unique index crew_email_once on public.crew (email) where deleted_at is null;

-- One row for each of the two places. An empty place has no crew_id.
create table public.event_heads (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  crew_id uuid references public.crew(id) on delete set null,
  slot int not null check (slot in (1, 2)),
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  unique (event_id, slot),
  unique (event_id, crew_id)
);
create index on public.event_heads (crew_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text,
  department text not null check (department in ('command', 'website', 'prize', 'social', 'events', 'operations', 'comms', 'judgement')),
  event_id uuid references public.events(id) on delete cascade,
  owner_id uuid references public.crew(id) on delete set null,
  due date,
  status text not null default 'todo' check (status in ('todo', 'doing', 'stuck', 'done')),
  stuck_reason text,
  -- Which line of the event checklist this came from. Keeps a checklist from being made twice.
  template_key text,
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (event_id, template_key)
);
create index on public.tasks (owner_id);

-- Files stay in Google Drive. This keeps the link, who owns it and whether it is ready.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null check (url ~ '^https://'),
  department text not null check (department in ('command', 'website', 'prize', 'social', 'events', 'operations', 'comms', 'judgement')),
  event_id uuid references public.events(id) on delete cascade,
  owner_id uuid references public.crew(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'ready')),
  -- Score sheets, entry codes, judge panels: only people with the judging switch see these.
  judging_only boolean not null default false,
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint judging_only_is_judgement check (not judging_only or department = 'judgement')
);
create index on public.documents (event_id);

-- Every change to the four tables above, written by the database itself so nothing can skip it.
create table public.control_history (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  who text,
  kind text not null,
  row_id uuid not null,
  action text not null check (action in ('added', 'changed', 'deleted', 'restored')),
  title text not null,
  -- {"status": ["todo", "done"]}: what it was, what it became
  changes jsonb not null default '{}',
  -- Was about judging-only things, before or after the change.
  judging_only boolean not null default false
);
create index on public.control_history (row_id);

-- A save names the version it started from (src/actions/control.ts). If someone saved in between, it finds nothing to change.
create function public.control_version() returns trigger language plpgsql as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end $$;

create function public.control_log() returns trigger language plpgsql set search_path = public as $$
declare
  was jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  now_is jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  row_now jsonb := case when tg_op = 'DELETE' then was else now_is end;
  diff jsonb;
  did text;
begin
  select coalesce(jsonb_object_agg(key, jsonb_build_array(was -> key, now_is -> key)), '{}') into diff
    from jsonb_object_keys(row_now) key
    where (was -> key) is distinct from (now_is -> key) and key not in ('id', 'version', 'updated_by', 'updated_at', 'created_at', 'deleted_at', 'template_key');
  did := case
    when tg_op = 'INSERT' then 'added'
    when tg_op = 'DELETE' then 'deleted'
    when was ->> 'deleted_at' is null and now_is ->> 'deleted_at' is not null then 'deleted'
    when was ->> 'deleted_at' is not null and now_is ->> 'deleted_at' is null then 'restored'
    else 'changed' end;
  if did = 'changed' and diff = '{}' then return null; end if;
  insert into control_history (who, kind, row_id, action, title, changes, judging_only) values (
    row_now ->> 'updated_by', tg_table_name, (row_now ->> 'id')::uuid, did,
    case when tg_table_name in ('event_heads', 'event_sections', 'judging_rounds')
      then coalesce((select title from events where id = (row_now ->> 'event_id')::uuid), 'An event') || ', '
        || case when tg_table_name = 'judging_rounds' then 'marking' else coalesce(row_now ->> 'section', 'head ' || (row_now ->> 'slot')) end
      else coalesce(row_now ->> 'title', row_now ->> 'full_name') end,
    diff,
    coalesce((was ->> 'judging_only')::boolean, false) or coalesce((now_is ->> 'judging_only')::boolean, false));
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['crew', 'event_heads', 'tasks', 'documents'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.control_version()', t || '_version', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.control_log()', t || '_log', t);
  end loop;
end $$;

-- When the first head of an event changes, the open event work moves with the place.
create function public.move_head_tasks() returns trigger language plpgsql set search_path = public as $$
declare before_id uuid := case when tg_op = 'UPDATE' then old.crew_id end;
begin
  if new.slot = 1 and new.crew_id is distinct from before_id then
    update tasks set owner_id = new.crew_id, updated_by = new.updated_by
      where event_id = new.event_id and department = 'events' and status <> 'done' and deleted_at is null
        and (owner_id is null or owner_id = before_id) and owner_id is distinct from new.crew_id;
  end if;
  return null;
end $$;
create trigger event_heads_move_tasks after insert or update of crew_id on public.event_heads for each row execute function public.move_head_tasks();

-- Someone who leaves the team lets go of their places, tasks and documents, all at once.
create function public.release_crew() returns trigger language plpgsql set search_path = public as $$
begin
  if old.deleted_at is null and new.deleted_at is not null then
    update event_heads set crew_id = null, updated_by = new.updated_by where crew_id = new.id;
    update tasks set owner_id = null, updated_by = new.updated_by where owner_id = new.id;
    update documents set owner_id = null, updated_by = new.updated_by where owner_id = new.id;
  end if;
  return null;
end $$;
create trigger crew_release after update of deleted_at on public.crew for each row execute function public.release_crew();

-- Deleting an event would take its tasks and documents with it. Hide it instead.
create function public.guard_event_delete() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from tasks where event_id = old.id and deleted_at is null) or exists (select 1 from documents where event_id = old.id and deleted_at is null)
    or exists (select 1 from event_sections where event_id = old.id and body <> '') then
    raise exception 'This event has tasks or documents in the control room. Hide it instead.';
  end if;
  return old;
end $$;
create trigger events_keep_work before delete on public.events for each row execute function public.guard_event_delete();

-- No grant to app_user on any of them: only the server reads and writes, after checking who is asking
-- (src/lib/control/access.ts).
alter table public.crew enable row level security;
alter table public.event_heads enable row level security;
alter table public.tasks enable row level security;
alter table public.documents enable row level security;
alter table public.control_history enable row level security;

-- The documentation of each event: ten sections, each saved on its own.
create table public.event_sections (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  -- Their titles and order: src/lib/control/document.ts
  section text not null check (section in ('overview', 'schedule', 'participation', 'structure', 'rules', 'judging', 'points', 'online', 'resources', 'additional')),
  -- Markdown
  body text not null default '' check (length(body) <= 30000),
  status text not null default 'empty' check (status in ('empty', 'draft', 'ready')),
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (event_id, section),
  constraint empty_means_empty check ((status = 'empty') = (body = ''))
);

create trigger event_sections_version before update on public.event_sections for each row execute function public.control_version();
create trigger event_sections_log after insert or update or delete on public.event_sections for each row execute function public.control_log();

-- A section that is ready finishes its task on the checklist, and one that is opened again reopens it.
-- The judging rubric is not here: Judgement finishes that one itself.
create function public.section_finishes_task() returns trigger language plpgsql set search_path = public as $$
declare
  key text := case new.section when 'schedule' then 'slot' when 'rules' then 'rules' when 'points' then 'points' end;
  before_status text := case when tg_op = 'UPDATE' then old.status end;
begin
  if key is null or new.status is not distinct from before_status then return null; end if;
  if new.status = 'ready' then
    update tasks set status = 'done', stuck_reason = null, updated_by = new.updated_by
      where event_id = new.event_id and template_key = key and department = 'events' and status <> 'done' and deleted_at is null;
  elsif before_status = 'ready' then
    update tasks set status = 'doing', updated_by = new.updated_by
      where event_id = new.event_id and template_key = key and department = 'events' and status = 'done' and deleted_at is null;
  end if;
  return null;
end $$;
create trigger event_sections_task after insert or update of status on public.event_sections for each row execute function public.section_finishes_task();

-- Like the rest of the control room: only the server reads and writes.
alter table public.event_sections enable row level security;

-- The outside judges of each event.
alter table public.events add column judges_needed int not null default 0 check (judges_needed between 0 and 20);
create table public.judges (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  full_name text not null,
  -- Where they work and what they do
  about text,
  email text,
  phone text,
  status text not null default 'ask' check (status in ('ask', 'asked', 'confirmed', 'declined')),
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on public.judges (event_id);
create trigger judges_version before update on public.judges for each row execute function public.control_version();
create trigger judges_log after insert or update or delete on public.judges for each row execute function public.control_log();

-- Like the rest of the control room: no grant to app_user, only the server reads and writes.
alter table public.judges enable row level security;

-- One for each event whose marking has started. The criteria are copied here, so the marks always fit them.
create table public.judging_rounds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'locked', 'approved')),
  -- [["Use of AI", 25], ...]
  criteria jsonb not null,
  version int not null default 1,
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Who is being judged. Copied when marking starts, so a team that changes later does not change the result.
create table public.judging_entries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.judging_rounds(event_id) on delete cascade,
  number int not null check (number > 0),
  name text not null,
  members text[] not null default '{}',
  batch text,
  zone text not null,
  team_id uuid references public.teams(id) on delete set null,
  user_id uuid references public.users(id) on delete set null,
  unique (event_id, number)
);

-- Whoever has the token can fill in this judge's marks. Kept apart from judges, so it never shows up in the history.
create table public.judge_links (
  judge_id uuid primary key references public.judges(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  submitted_at timestamptz
);

create table public.judge_marks (
  judge_id uuid not null references public.judges(id) on delete cascade,
  entry_id uuid not null references public.judging_entries(id) on delete cascade,
  -- One for each criterion, null while it is empty
  marks jsonb not null,
  -- The judge knows this team, so their marks do not count for it
  knows boolean not null default false,
  complete boolean not null,
  updated_at timestamptz not null default now(),
  primary key (judge_id, entry_id)
);
create index on public.judge_marks (entry_id);

create trigger judging_rounds_version before update on public.judging_rounds for each row execute function public.control_version();
create trigger judging_rounds_log after insert or update or delete on public.judging_rounds for each row execute function public.control_log();

-- Only the server reads and writes. Judges come in through their link (src/app/judge).
alter table public.judging_rounds enable row level security;
alter table public.judging_entries enable row level security;
alter table public.judge_links enable row level security;
alter table public.judge_marks enable row level security;

-- Events where every team comes from one zone, and only the first few complete teams of a zone play (Big Bull).
-- Empty: teams can mix zones and there is no limit for a zone.
alter table public.events add column teams_per_zone int check (teams_per_zone between 1 and 20);
-- When the team reached its smallest allowed size. The earliest teams of a zone get its places.
alter table public.teams add column complete_at timestamptz;

-- One team for each event, no joining after registration closes, and no team above its largest size. Two people can press Join in the
-- same second, so the database checks it. In a zone event the zone of a team is the zone of its leader.
create function public.guard_team() returns trigger language plpgsql security definer set search_path = public as $$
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
create trigger teams_guard before insert on public.teams for each row execute function public.guard_team();

create function public.guard_team_zone() returns trigger language plpgsql security definer set search_path = public as $$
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

-- An open event takes no registration: anyone joins on the day (Reverse Feud). The website shows no Register button, and the
-- database refuses a team or a registration for it.
alter table public.events add column open_entry boolean not null default false;

create function public.refuse_open_entry(event uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from events where id = event and open_entry) then
    raise exception 'This event needs no registration. Just join it on the day.';
  end if;
end $$;

create function public.guard_registration() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform refuse_open_entry(new.event_id);
  return new;
end $$;
create trigger registrations_open_entry before insert on public.registrations for each row execute function public.guard_registration();
create trigger teams_open_entry before insert on public.teams for each row execute function public.guard_registration();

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
  bonus integer not null default 0 check (bonus between 0 and 100000),
  -- Rules broken. Each takes PENALTY (25) points off the final rating.
  penalties integer not null default 0 check (penalties between 0 and 20),
  -- The playing 11 came in late: PENALTY (25) points off and no captain or vice captain bonus.
  late_eleven boolean not null default false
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

-- Who plays comes from the lists the Zonal Representatives send: the website admin puts them in, students no longer sign up
-- for events or make teams. A person is matched by their IIMB email when they sign in, so the list can go in before they
-- have an account. Submissions are slots an event head sets up, each with its own fields.
-- Only the server reads and writes these tables (no grant to app_user).

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  -- The team name, or the person's name in an individual event
  name text not null check (length(name) between 1 and 80),
  zone text not null check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
    'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  -- 1: everyone on the list. The event heads move the shortlisted ones on to 2, 3 and so on.
  round integer not null default 1 check (round between 1 and 10),
  created_at timestamptz not null default now(),
  unique (event_id, zone, name)
);
create index if not exists entries_event on public.entries (event_id);

create table if not exists public.entry_members (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries(id) on delete cascade,
  -- Copied from the entry, so the database can keep a person in one entry of an event
  event_id uuid not null references public.events(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$'),
  full_name text not null check (length(full_name) between 1 and 80),
  phone text not null default '' check (length(phone) <= 20),
  batch text not null default '' check (length(batch) <= 20),
  leader boolean not null default false,
  -- Anything else the list of this event has, such as a BGMI ID or a Chess.com username
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  unique (event_id, email)
);
create index if not exists entry_members_entry on public.entry_members (entry_id);
create index if not exists entry_members_email on public.entry_members (email);

-- The event of a member is always the event of its entry
create or replace function public.entry_member_event() returns trigger language plpgsql as $$
begin
  select event_id into new.event_id from public.entries where id = new.entry_id;
  return new;
end $$;
drop trigger if exists entry_members_event on public.entry_members;
create trigger entry_members_event before insert or update of entry_id on public.entry_members for each row execute function public.entry_member_event();

-- One thing to hand in, such as "Case deck" or "Final submission". Its fields are set by the event heads:
-- [{"key": "ppt", "label": "PPT link", "type": "link", "required": true, "private": false, "help": "..."}]
-- type: link, github, text, long, number. private: only the event heads see it, never the judges.
create table if not exists public.submission_slots (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  title text not null check (length(title) between 1 and 80),
  instructions text not null default '' check (length(instructions) <= 2000),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  -- Only entries that reached this round may hand it in
  round integer not null default 1 check (round between 1 and 10),
  fields jsonb not null check (jsonb_typeof(fields) = 'array' and jsonb_array_length(fields) between 1 and 12),
  updated_by text,
  created_at timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index if not exists submission_slots_event on public.submission_slots (event_id);

create table if not exists public.submissions (
  slot_id uuid not null references public.submission_slots(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  submitted_by text not null,
  submitted_at timestamptz not null default now(),
  primary key (slot_id, entry_id)
);
create index if not exists submissions_entry on public.submissions (entry_id);

-- Wins and judging remember the entry they came from
alter table public.judging_entries add column if not exists entry_id uuid references public.entries(id) on delete set null;
alter table public.event_winners add column if not exists entry_id uuid references public.entries(id) on delete set null;
create unique index if not exists event_winners_entry on public.event_winners (event_id, entry_id);

alter table public.entries enable row level security;
alter table public.entry_members enable row level security;
alter table public.submission_slots enable row level security;
alter table public.submissions enable row level security;

-- Students no longer sign up or make teams: the lists come from the ZRs. The old tables take nothing new.
create or replace function public.refuse_self_registration() returns trigger language plpgsql as $$
begin
  raise exception 'Your Zonal Representative signs your zone up for events. Students cannot register or make teams themselves.';
end $$;
drop trigger if exists registrations_from_zr on public.registrations;
create trigger registrations_from_zr before insert on public.registrations for each row execute function public.refuse_self_registration();
drop trigger if exists teams_from_zr on public.teams;
create trigger teams_from_zr before insert on public.teams for each row execute function public.refuse_self_registration();
drop trigger if exists team_members_from_zr on public.team_members;
create trigger team_members_from_zr before insert on public.team_members for each row execute function public.refuse_self_registration();
drop trigger if exists team_join_requests_from_zr on public.team_join_requests;
create trigger team_join_requests_from_zr before insert on public.team_join_requests for each row execute function public.refuse_self_registration();

-- The columns a ZR list of this event needs on top of zone, team, name, email, phone, batch and leader, such as "BGMI ID".
-- They become columns of the Excel format of the event, and every row must fill them.
alter table public.events add column if not exists list_columns text[] not null default '{}'
  check (cardinality(list_columns) <= 8 and array_to_string(list_columns, '') !~ '[\t\n\r]');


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


-- A team hands in each submission once. After that it is locked: nobody changes it, not even through the server.
create or replace function public.submission_locked() returns trigger language plpgsql as $$
begin
  raise exception 'This was already handed in and cannot be changed';
end $$;
drop trigger if exists submissions_locked on public.submissions;
create trigger submissions_locked before update on public.submissions for each row execute function public.submission_locked();


-- IPL Auction: once the desk closes the bidding, each team names its playing 11, and from those a captain (rating counts twice)
-- and a vice captain (one and a half times). Only the playing 11 counts for the result.
alter table public.auction_rules add column if not exists closed_at timestamptz;
alter table public.auction_players add column if not exists playing boolean not null default false;
alter table public.auction_teams
  add column if not exists captain uuid references public.auction_players(id) on delete set null,
  add column if not exists vice_captain uuid references public.auction_players(id) on delete set null,
  add column if not exists chosen_by text,
  add column if not exists chosen_at timestamptz;
alter table public.auction_teams drop constraint if exists auction_teams_two_people;
alter table public.auction_teams add constraint auction_teams_two_people check (captain is null or vice_captain is null or captain <> vice_captain);

-- Saves the 11, the captain and the vice captain together. A team does it once; "again" lets the desk change it.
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
revoke execute on function public.auction_lineup(uuid, uuid[], uuid, uuid, text, boolean) from public;

-- The page where Zonal Representatives fill in their lists (/zr), opened with the code of their zone.
-- What they save waits here until a website admin presses Populate Data (Admin > ZR lists), which puts it in entries.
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

-- "Express your interest" on an event: a student leaves their name, and the team shares the list with the ZR of the zone.
-- It is not a registration. The final names still come from the ZR lists.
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


-- Reverse Feud: the absurd solutions and the problems behind each, for the board on the live screen.
-- Only the server reads and writes it (no grant to app_user), after checking that the person runs Reverse Feud.
-- The questions themselves are not in this file, because the code is public. They are typed in on the desk.
create table if not exists public.feud_questions (
  position integer primary key check (position between 1 and 40),
  solution text not null check (length(solution) between 1 and 300),
  problems text[] not null check (cardinality(problems) between 1 and 8)
);
alter table public.feud_questions enable row level security;


-- The case of a case competition: a PDF that stays closed until opens_at. The clock of the database decides, not the phone of the student.
-- Only the server reads it (no grant to app_user). The PDF is not in the code, because the code is public.
create table if not exists public.event_cases (
  event_id uuid primary key references public.events(id) on delete cascade,
  opens_at timestamptz not null,
  file_name text not null check (file_name ~ '^[A-Za-z0-9 ._-]{1,100}\.pdf$'),
  pdf bytea not null check (length(pdf) between 1 and 4000000)
);
alter table public.event_cases enable row level security;


-- Students who signed up on a list of their Zonal Representative instead of the website, only to count unique students (Admin > Interest).
-- Only the server reads it (no grant to app_user). The names are not in this file, because the code is public.
create table if not exists public.outside_signups (
  id uuid primary key default gen_random_uuid(),
  -- Such as "West Zone 1 list". A new version of a list replaces the lines with its name.
  source text not null check (length(source) between 1 and 60),
  full_name text not null check (length(full_name) between 1 and 120),
  -- Two when the login email is written another way. Empty when the list has none.
  emails text[] not null default '{}',
  phone text not null default '',
  roll text not null default '',
  zone text not null check (zone in ('NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
    'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE')),
  batch text not null check (batch in ('Batch 1', 'Batch 2', 'Batch 3'))
);
alter table public.outside_signups enable row level security;
