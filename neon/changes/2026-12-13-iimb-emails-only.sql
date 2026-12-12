-- Accounts and the allowed list only take @iimb.ac.in addresses. Fails without changing anything if another kind is already there.
begin;
alter table public.allowed_emails add constraint allowed_emails_iimb_only check (email ~ '^[^@[:space:]]+@iimb\.ac\.in$');
alter table public.users add constraint users_iimb_only check (email ~ '^[^@[:space:]]+@iimb\.ac\.in$');
commit;
