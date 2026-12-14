-- Marks from the outside judges: each has a private link, Judgement locks the result, the President or a Vice President
-- approves it, and only then it reaches the leaderboard. Adds only, apart from the wording of five unfinished drafts.
begin;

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

-- The history names a round by its event.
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
    case when tg_table_name in ('event_heads', 'event_sections', 'judging_rounds')
      then coalesce((select title from events where id = (row_now ->> 'event_id')::uuid), 'An event') || ', '
        || case when tg_table_name = 'judging_rounds' then 'marking' else coalesce(row_now ->> 'section', 'head ' || (row_now ->> 'slot')) end
      else coalesce(row_now ->> 'title', row_now ->> 'full_name') end,
    diff,
    coalesce((was ->> 'judging_only')::boolean, false) or coalesce((now_is ->> 'judging_only')::boolean, false));
  return null;
end $$;

create trigger judging_rounds_version before update on public.judging_rounds for each row execute function public.control_version();
create trigger judging_rounds_log after insert or update or delete on public.judging_rounds for each row execute function public.control_log();

-- Only the server reads and writes. Judges come in through their link (src/app/judge).
alter table public.judging_rounds enable row level security;
alter table public.judging_entries enable row level security;
alter table public.judge_links enable row level security;
alter table public.judge_marks enable row level security;

-- Judges see the names of the teams. The drafts said they only see numbers.
update public.event_sections set updated_by = 'First draft', body = replace(replace(body,
    'Entries carry a number (E01, E02 and so on).', 'Judges see the name of the team and an entry number (E01, E02 and so on). A judge who knows a team says so, and does not mark it.'),
    'Entries carry a number (E01, E02 and so on) on the score sheet.', 'Judges see the name of the team and an entry number (E01, E02 and so on). A judge who knows a team says so, and does not mark it.')
  where section = 'judging' and status <> 'ready' and body like '%Entries carry a number (E01, E02 and so on)%';
update public.event_sections set updated_by = 'First draft', body = replace(body,
    'Teams are known only by an entry number (E01, E02 and so on). Do not write names in the deck', 'Write the name of the team on the first slide')
  where section = 'structure' and status <> 'ready' and body like '%Teams are known only by an entry number%';
update public.event_sections set updated_by = 'First draft', body = replace(body, E'- Writing names in the deck after one reminder\n', '')
  where section = 'rules' and status <> 'ready' and body like '%Writing names in the deck after one reminder%';

commit;
