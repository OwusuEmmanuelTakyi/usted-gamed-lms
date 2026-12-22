-- =========================================================
-- Migration: Restore public.is_admin()
-- =========================================================
-- The live database had a version of is_admin() that returned false
-- for accounts whose profiles.role is 'admin', which broke every admin
-- policy and the admin RPCs ("Not allowed"). This puts back the
-- definition from the RLS migration: an admin is anyone whose own
-- profile row has role = 'admin'.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role from public.profiles where id = (select auth.uid())) = 'admin',
    false
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
