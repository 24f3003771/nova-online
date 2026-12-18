-- The Website team (Madhwendra Shukla and Ishaan Jha, who build and run the site) gets its own place in the control room.
alter table public.crew drop constraint if exists crew_department_check;
alter table public.crew add constraint crew_department_check check (department in ('command', 'website', 'prize', 'social', 'events', 'operations', 'comms', 'judgement'));
alter table public.tasks drop constraint if exists tasks_department_check;
alter table public.tasks add constraint tasks_department_check check (department in ('command', 'website', 'prize', 'social', 'events', 'operations', 'comms', 'judgement'));
alter table public.documents drop constraint if exists documents_department_check;
alter table public.documents add constraint documents_department_check check (department in ('command', 'website', 'prize', 'social', 'events', 'operations', 'comms', 'judgement'));
