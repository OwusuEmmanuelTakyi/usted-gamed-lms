-- =========================================================
-- Migration 7: Lecturer view of student progress
-- =========================================================

create or replace function public.get_course_students(p_course_id uuid)
returns table (
  student_id uuid,
  full_name text,
  enrolled_at timestamptz,
  lessons_done integer,
  total_lessons integer,
  last_active timestamptz,
  avg_quiz_percent integer,
  total_xp integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if (select auth.uid()) is null then
    raise exception 'Not logged in';
  end if;

  -- Only the course's lecturer or an admin may look
  if not (
    public.is_admin()
    or exists (
      select 1 from public.courses c
      where c.id = p_course_id and c.lecturer_id = (select auth.uid())
    )
  ) then
    raise exception 'Not allowed';
  end if;

  return query
  with course_lessons as (
    select l.id
    from public.lessons l
    join public.modules m on m.id = l.module_id
    where m.course_id = p_course_id
  ),
  totals as (
    select count(*)::integer as n from course_lessons
  ),
  done as (
    select lp.student_id, count(*)::integer as n, max(lp.completed_at) as last_at
    from public.lesson_progress lp
    where lp.lesson_id in (select id from course_lessons)
    group by lp.student_id
  ),
  best as (
    -- each student's best quiz score per lesson
    select qa.student_id, qa.lesson_id,
           max(qa.score::numeric / nullif(qa.total, 0)) as pct,
           max(qa.created_at) as last_at
    from public.quiz_attempts qa
    where qa.lesson_id in (select id from course_lessons)
    group by qa.student_id, qa.lesson_id
  ),
  quiz as (
    select b.student_id,
           round(avg(b.pct) * 100)::integer as avg_pct,
           max(b.last_at) as last_at
    from best b
    group by b.student_id
  )
  select e.student_id,
         coalesce(nullif(trim(p.full_name), ''), 'Student'),
         e.enrolled_at,
         coalesce(d.n, 0),
         (select t.n from totals t),
         greatest(d.last_at, q.last_at),
         q.avg_pct,
         coalesce(s.total_xp, 0)
  from public.enrollments e
  join public.profiles p on p.id = e.student_id
  left join done d on d.student_id = e.student_id
  left join quiz q on q.student_id = e.student_id
  left join public.student_stats s on s.student_id = e.student_id
  where e.course_id = p_course_id
  order by greatest(d.last_at, q.last_at) desc nulls last, p.full_name;
end;
$$;

revoke execute on function public.get_course_students(uuid) from public, anon;
grant execute on function public.get_course_students(uuid) to authenticated;