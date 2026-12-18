-- The Outreach team signs in with @iimbx.iimb.ac.in emails, so the site takes those as well as @iimb.ac.in.
-- Sign up is still limited to the Allowed emails list (site_settings.allowed_list_only).
alter table public.allowed_emails drop constraint if exists allowed_emails_iimb_only;
alter table public.allowed_emails add constraint allowed_emails_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$');
alter table public.users drop constraint if exists users_iimb_only;
alter table public.users add constraint users_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$');
alter table public.crew drop constraint if exists crew_iimb_only;
alter table public.crew add constraint crew_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$' and email = lower(email));
alter table public.entry_members drop constraint if exists entry_members_email_check;
alter table public.entry_members add constraint entry_members_email_check check (email = lower(btrim(email)) and email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$');
