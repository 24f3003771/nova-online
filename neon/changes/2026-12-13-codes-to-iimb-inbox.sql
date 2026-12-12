-- Login and emailed codes now use the IIMB address itself. Keeps the old allowed_emails.gmail column, which nothing reads any more.
begin;
-- People who already have an account keep it, under their IIMB address.
update neon_auth."user" a set email = u.email from public.users u where u.id = a.id and a.email <> u.email;
update public.signups set gmail = iimb_email;
alter table public.signups rename column gmail to email;
alter table public.signups drop column iimb_email;

create or replace function public.finish_signup(uid uuid, login_email text) returns void language plpgsql as $$
declare s public.signups; a public.allowed_emails;
begin
  select * into s from public.signups where email = lower(login_email);
  if not found then return; end if;
  select * into a from public.allowed_emails where email = s.email;
  if not found then raise exception 'This email is not on the allowed list'; end if;
  insert into public.users (id, full_name, email, phone, pincode, state, city, batch, zone, type_id, role_id)
  values (uid, s.profile->>'fullName', s.email, s.profile->>'phone', s.profile->>'pincode', s.profile->>'state',
    s.profile->>'city', s.profile->>'batch', s.profile->>'zone',
    (select id from public.user_types where name = coalesce(s.profile->>'userType', 'iimb_student')),
    (select id from public.user_roles where name = a.starting_role))
  on conflict (id) do nothing;
  delete from public.signups where email = s.email;
end $$;

revoke insert, update on public.allowed_emails from app_user;
grant insert (email, added_by), update (email) on public.allowed_emails to app_user;
commit;
