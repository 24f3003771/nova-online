-- A short line about a person on the team page, such as "UI and design".
alter table public.crew add column if not exists note text check (length(note) <= 120);
