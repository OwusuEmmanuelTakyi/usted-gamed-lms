-- =========================================================
-- Migration 3: Create a profile automatically on signup
-- =========================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'student'   -- everyone starts as a student, never trust the signup form for roles
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nobody should call this function directly; only the trigger uses it
revoke execute on function public.handle_new_user() from public, anon, authenticated;