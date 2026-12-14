-- The outside judges of each event, and how many each event needs.
-- Adds only, apart from one line in the Hackathon draft: three judges instead of two.
begin;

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

update public.events e set judges_needed = n.needed
  from (values ('British Parliamentary Debate', 4), ('Ad War', 2), ('Hackathon', 3), ('Case Competition', 3), ('Venture Vault', 3)) n(title, needed)
  where e.title = n.title;

update public.event_sections s set body = replace(s.body, 'At least two with a technical background', 'At least three with a technical background'), updated_by = 'First draft'
  from public.events e where e.id = s.event_id and e.title = 'Hackathon' and s.section = 'resources' and s.body like '%At least two with a technical background%';

commit;
