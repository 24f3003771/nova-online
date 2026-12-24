-- The case of a case competition: a PDF that stays closed until opens_at. The clock of the database decides, not the phone of the student.
-- Only the server reads it (no grant to app_user). The PDF is not in the code, because the code is public.
create table if not exists public.event_cases (
  event_id uuid primary key references public.events(id) on delete cascade,
  opens_at timestamptz not null,
  file_name text not null check (file_name ~ '^[A-Za-z0-9 ._-]{1,100}\.pdf$'),
  pdf bytea not null check (length(pdf) between 1 and 4000000)
);
alter table public.event_cases enable row level security;
