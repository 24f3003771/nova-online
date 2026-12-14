-- Level 3 (event heads) and level 2 (the rest of the team) only get the control room, which the server checks by itself.
-- The allowed list, hidden events and announcements are for level 4 and up.
begin;
alter policy manage on public.allowed_emails using ((select my_level()) >= 4) with check ((select my_level()) >= 4);
alter policy read_active on public.events using (is_active or (select my_level()) >= 4);
alter policy manage on public.announcements using ((select my_level()) >= 4) with check ((select my_level()) >= 4);
commit;
