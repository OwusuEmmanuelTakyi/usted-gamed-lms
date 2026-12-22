-- =========================================================
-- Migration: Student IDs and profile emails
-- =========================================================
-- 1. Keep profiles.email in step with the login email (auth.users).
-- 2. Store a unique student ID for new students, so they can log in
--    with "student ID + password" as well as "email + password".
-- Existing accounts keep working with email; their student_id stays empty.

-- ---------- 1. Columns ----------
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists student_id text;

-- One account per student ID, ignoring letter case.
create unique index if not exists profiles_student_id_unique
  on public.profiles (upper(student_id))
  where student_id is not null;

-- ---------- 2. Fill in emails for everyone who already exists ----------
update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id
  and p.email is distinct from u.email;

-- ---------- 3. Copy email + student ID from the login on signup ----------
-- Runs after on_auth_user_created (triggers fire in name order), so the
-- profile row already exists.
create or replace function public.sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id text;
begin
  -- Tell guard_profile_identity this change comes from the login itself.
  perform set_config('app.syncing_profile', 'on', true);

  if tg_op = 'INSERT' then
    v_student_id := nullif(upper(trim(new.raw_user_meta_data ->> 'student_id')), '');
    update public.profiles
    set email = new.email,
        student_id = coalesce(student_id, v_student_id)
    where id = new.id;
  else
    update public.profiles
    set email = new.email
    where id = new.id;
  end if;

  perform set_config('app.syncing_profile', 'off', true);
  return new;
end;
$$;

revoke execute on function public.sync_profile_from_auth() from public, anon, authenticated;

drop trigger if exists on_auth_user_sync_profile on auth.users;
create trigger on_auth_user_sync_profile
  after insert or update of email on auth.users
  for each row execute function public.sync_profile_from_auth();

-- ---------- 4. Users may not edit their own email or student ID ----------
-- Students can update their own profile row (e.g. their name), so without
-- this they could claim someone else's student ID. Admins, the sync trigger
-- above, and the Supabase dashboard (no logged-in user) are still allowed.
create or replace function public.guard_profile_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.email is distinct from old.email
      or new.student_id is distinct from old.student_id)
     and coalesce(current_setting('app.syncing_profile', true), 'off') <> 'on'
     and (select auth.uid()) is not null
     and not public.is_admin() then
    raise exception 'Only admins can change an email or student ID';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_identity on public.profiles;
create trigger guard_profile_identity
  before update on public.profiles
  for each row execute function public.guard_profile_identity();

-- ---------- 5. Server-only lookups for login and signup ----------
-- Only the service role (used by the Next.js server) may call these, so
-- the public API can never turn a student ID into an email address.
create or replace function public.email_for_student_id(p_student_id text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where upper(p.student_id) = upper(trim(p_student_id))
  limit 1;
$$;

create or replace function public.student_id_taken(p_student_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where upper(student_id) = upper(trim(p_student_id))
  );
$$;

revoke execute on function public.email_for_student_id(text) from public, anon, authenticated;
revoke execute on function public.student_id_taken(text) from public, anon, authenticated;
grant execute on function public.email_for_student_id(text) to service_role;
grant execute on function public.student_id_taken(text) to service_role;
