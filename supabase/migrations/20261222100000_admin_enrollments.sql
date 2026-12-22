-- =========================================================
-- Migration 11: Admins can enrol students in courses
-- =========================================================

-- Students can still only enrol themselves (enrollments_insert_self).
-- This adds a second rule: an admin may enrol any *student* account
-- in any published course (students cannot open draft courses).
create policy "enrollments_insert_admin"
  on public.enrollments for insert to authenticated
  with check (
    public.is_admin()
    and exists (
      select 1 from public.profiles p
      where p.id = enrollments.student_id
        and p.role = 'student'
    )
    and exists (
      select 1 from public.courses c
      where c.id = enrollments.course_id and c.is_published
    )
  );

-- Removing an enrolment is already allowed for admins by
-- "enrollments_delete_self_or_admin", so nothing to add for delete.
