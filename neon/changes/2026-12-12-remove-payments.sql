-- For databases made before payments were removed. Stops without changing anything if any payment was ever sent.
begin;
do $$ begin
  if exists (select 1 from public.payment_submissions) then raise exception 'There are payments in this database. Save them first.'; end if;
end $$;

create or replace function public.guard_user_update() returns trigger language plpgsql as $$
begin
  if current_user <> 'app_user' then return new; end if;
  if new.id <> old.id or new.email <> old.email then
    raise exception 'Email cannot be changed here';
  end if;
  if new.role_id is distinct from old.role_id and public.my_level() < 5 then
    raise exception 'Only a super admin can change roles';
  end if;
  if new.type_id is distinct from old.type_id and public.my_level() < 4 then
    raise exception 'Only an admin can change the user type';
  end if;
  return new;
end $$;

create or replace function public.finish_signup(uid uuid, login_email text) returns void language plpgsql as $$
declare s public.signups; a public.allowed_emails;
begin
  select * into s from public.signups where gmail = lower(login_email);
  if not found then return; end if;
  select * into a from public.allowed_emails where email = s.iimb_email and gmail = s.gmail;
  if not found then raise exception 'This email is not on the allowed list'; end if;
  insert into public.users (id, full_name, email, phone, pincode, state, city, batch, zone, type_id, role_id)
  values (uid, s.profile->>'fullName', s.iimb_email, s.profile->>'phone', s.profile->>'pincode', s.profile->>'state',
    s.profile->>'city', s.profile->>'batch', s.profile->>'zone',
    (select id from public.user_types where name = coalesce(s.profile->>'userType', 'iimb_student')),
    (select id from public.user_roles where name = a.starting_role))
  on conflict (id) do nothing;
  delete from public.signups where gmail = s.gmail;
end $$;

drop table public.payment_submissions;
alter table public.users drop column payment_status;
commit;
