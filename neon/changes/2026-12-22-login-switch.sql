-- Show login or hide it. Hidden, students cannot log in or register and nothing is sent to Microsoft;
-- the Nova team (level 2 and above) still logs in with a password at /login?team=1.
alter table public.site_settings add column if not exists login_open boolean not null default true;
