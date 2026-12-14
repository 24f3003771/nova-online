-- The documentation of each event, written inside the control room: ten sections, each saved on its own.
-- Needs 2026-12-14-control-room.sql first. Nothing that is already there changes, apart from three functions of the control room.
begin;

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

create or replace function public.control_log() returns trigger language plpgsql set search_path = public as $$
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
    case when tg_table_name in ('event_heads', 'event_sections')
      then coalesce((select title from events where id = (row_now ->> 'event_id')::uuid), 'An event') || ', ' || coalesce(row_now ->> 'section', 'head ' || (row_now ->> 'slot'))
      else coalesce(row_now ->> 'title', row_now ->> 'full_name') end,
    diff,
    coalesce((was ->> 'judging_only')::boolean, false) or coalesce((now_is ->> 'judging_only')::boolean, false));
  return null;
end $$;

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

create or replace function public.guard_event_delete() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from tasks where event_id = old.id and deleted_at is null) or exists (select 1 from documents where event_id = old.id and deleted_at is null)
    or exists (select 1 from event_sections where event_id = old.id and body <> '') then
    raise exception 'This event has tasks or documents in the control room. Hide it instead.';
  end if;
  return old;
end $$;

-- Like the rest of the control room: only the server reads and writes.
alter table public.event_sections enable row level security;

commit;
