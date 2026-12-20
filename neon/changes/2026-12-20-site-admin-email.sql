-- The site owner's admin mailbox, admin@dbeos.in, is the one address outside IIMB that may log in.
-- It has no Microsoft login (that is IIMB only). Its password is set with Forgot password on the login page.
alter table public.allowed_emails drop constraint allowed_emails_iimb_only;
alter table public.allowed_emails add constraint allowed_emails_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$' or email = 'admin@dbeos.in');
alter table public.users drop constraint users_iimb_only;
alter table public.users add constraint users_iimb_only check (email ~ '^[^@[:space:]]+@(iimbx\.)?iimb\.ac\.in$' or email = 'admin@dbeos.in');
