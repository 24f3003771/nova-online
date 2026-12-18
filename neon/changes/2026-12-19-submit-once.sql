-- A team hands in each submission once. After that it is locked: nobody changes it, not even through the server.
create or replace function public.submission_locked() returns trigger language plpgsql as $$
begin
  raise exception 'This was already handed in and cannot be changed';
end $$;
drop trigger if exists submissions_locked on public.submissions;
create trigger submissions_locked before update on public.submissions for each row execute function public.submission_locked();
