-- Reverse Feud: the absurd solutions and the problems behind each, for the board on the live screen.
-- Only the server reads and writes it (no grant to app_user), after checking that the person runs Reverse Feud.
-- The questions themselves are not in this file, because the code is public. They are typed in on the desk.
create table if not exists public.feud_questions (
  position integer primary key check (position between 1 and 40),
  solution text not null check (length(solution) between 1 and 300),
  problems text[] not null check (cardinality(problems) between 1 and 8)
);
alter table public.feud_questions enable row level security;
