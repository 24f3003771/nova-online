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
  email text not null check (email = lower(btrim(email)) and email ~ '^[^@[:space:]]+@iimb\.ac\.in$'),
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
