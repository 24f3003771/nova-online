-- Control room: who is on the team, who heads which event, their tasks, their documents, and a history of every change.
-- Adds only: nothing that is already there changes.
begin;

-- The organising team. People are matched to their login by email, so they can be added before they register.
-- What they may do here has nothing to do with their role on the website:
--   view    sees everything except judging, changes only their own tasks
--   edit    runs their own team
--   manage  runs everything, people and permissions included
--   judging sees scores and entry codes. A switch of its own, whatever the level
create table public.crew (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text constraint crew_iimb_only check (email ~ '^[^@[:space:]]+@iimb\.ac\.in$' and email = lower(email)),
  batch text,
  department text not null check (department in ('command', 'prize', 'social', 'events', 'operations', 'comms', 'judgement')),
  post text not null check (post in ('president', 'vp', 'head', 'assistant', 'member')),
  access text not null default 'view' check (access in ('view', 'edit', 'manage')),
  judging boolean not null default false,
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
  department text not null check (department in ('command', 'prize', 'social', 'events', 'operations', 'comms', 'judgement')),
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
  department text not null check (department in ('command', 'prize', 'social', 'events', 'operations', 'comms', 'judgement')),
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
    case when tg_table_name = 'event_heads'
      then coalesce((select title from events where id = (row_now ->> 'event_id')::uuid), 'An event') || ', head ' || (row_now ->> 'slot')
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
  if exists (select 1 from tasks where event_id = old.id and deleted_at is null) or exists (select 1 from documents where event_id = old.id and deleted_at is null) then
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

commit;
