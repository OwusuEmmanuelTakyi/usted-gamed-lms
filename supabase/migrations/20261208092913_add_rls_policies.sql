-- =========================================================
-- Migration 2: Row Level Security policies
-- =========================================================

-- ---------- Helper functions ----------
-- "security definer" lets these read profiles without being
-- blocked by the profiles policies (avoids an endless loop).

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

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

-- Only logged-in users may call these helpers
revoke execute on function public.current_user_role() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- Block users from promoting themselves ----------
-- Without this, a student could edit their own profile and set role = 'admin'.
-- Changes made from the Supabase dashboard (no logged-in user) are still allowed,
-- which is how you will create the first admin.

create or replace function public.prevent_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and (select auth.uid()) is not null
     and not public.is_admin() then
    raise exception 'Only admins can change a user role';
  end if;
  return new;
end;
$$;

create trigger prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- ---------- PROFILES ----------
create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles_update_admin"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- COURSES ----------
create policy "courses_select_visible"
  on public.courses for select to authenticated
  using (
    is_published
    or lecturer_id = (select auth.uid())
    or public.is_admin()
  );

create policy "courses_insert_lecturer"
  on public.courses for insert to authenticated
  with check (
    lecturer_id = (select auth.uid())
    and public.current_user_role() in ('lecturer', 'admin')
  );

create policy "courses_update_owner_or_admin"
  on public.courses for update to authenticated
  using (lecturer_id = (select auth.uid()) or public.is_admin())
  with check (lecturer_id = (select auth.uid()) or public.is_admin());

create policy "courses_delete_owner_or_admin"
  on public.courses for delete to authenticated
  using (lecturer_id = (select auth.uid()) or public.is_admin());

-- ---------- MODULES ----------
-- Anyone who can see the course can see its modules
-- (the subquery already follows the courses rules above).
create policy "modules_select_visible"
  on public.modules for select to authenticated
  using (
    exists (select 1 from public.courses c where c.id = modules.course_id)
  );

create policy "modules_insert_owner_or_admin"
  on public.modules for insert to authenticated
  with check (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  );

create policy "modules_update_owner_or_admin"
  on public.modules for update to authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  );

create policy "modules_delete_owner_or_admin"
  on public.modules for delete to authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  );

-- ---------- LESSONS ----------
create policy "lessons_select_visible"
  on public.lessons for select to authenticated
  using (
    exists (select 1 from public.modules m where m.id = lessons.module_id)
  );

create policy "lessons_insert_owner_or_admin"
  on public.lessons for insert to authenticated
  with check (
    exists (
      select 1
      from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = lessons.module_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  );

create policy "lessons_update_owner_or_admin"
  on public.lessons for update to authenticated
  using (
    exists (
      select 1
      from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = lessons.module_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  )
  with check (
    exists (
      select 1
      from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = lessons.module_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  );

create policy "lessons_delete_owner_or_admin"
  on public.lessons for delete to authenticated
  using (
    exists (
      select 1
      from public.modules m
      join public.courses c on c.id = m.course_id
      where m.id = lessons.module_id
        and (c.lecturer_id = (select auth.uid()) or public.is_admin())
    )
  );

-- ---------- ENROLLMENTS ----------
create policy "enrollments_select"
  on public.enrollments for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id
        and c.lecturer_id = (select auth.uid())
    )
  );

-- A student can only enroll themselves, and only in a published course
create policy "enrollments_insert_self"
  on public.enrollments for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id and c.is_published
    )
  );

create policy "enrollments_delete_self_or_admin"
  on public.enrollments for delete to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());

-- ---------- LESSON PROGRESS ----------
create policy "progress_select"
  on public.lesson_progress for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1
      from public.lessons l
      join public.modules m on m.id = l.module_id
      join public.courses c on c.id = m.course_id
      where l.id = lesson_progress.lesson_id
        and c.lecturer_id = (select auth.uid())
    )
  );

-- A student can only mark progress for themselves, in a course they are enrolled in
create policy "progress_insert_self_if_enrolled"
  on public.lesson_progress for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and exists (
      select 1
      from public.lessons l
      join public.modules m on m.id = l.module_id
      join public.enrollments e on e.course_id = m.course_id
      where l.id = lesson_progress.lesson_id
        and e.student_id = (select auth.uid())
    )
  );

create policy "progress_delete_self_or_admin"
  on public.lesson_progress for delete to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());