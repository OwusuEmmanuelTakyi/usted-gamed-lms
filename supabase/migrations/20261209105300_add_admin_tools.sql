-- =========================================================
-- Migration 10: Admin tools
-- =========================================================

-- ---------- 1. Platform overview numbers (admins only) ----------
create or replace function public.get_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_week timestamptz :=
    date_trunc('week', now() at time zone 'Africa/Accra') at time zone 'Africa/Accra';
  v_today timestamptz :=
    date_trunc('day', now() at time zone 'Africa/Accra') at time zone 'Africa/Accra';
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  return jsonb_build_object(
    'students',
      (select count(*) from public.profiles where role = 'student'),
    'lecturers',
      (select count(*) from public.profiles where role = 'lecturer'),
    'admins',
      (select count(*) from public.profiles where role = 'admin'),
    'courses_published',
      (select count(*) from public.courses where is_published),
    'courses_draft',
      (select count(*) from public.courses where not is_published),
    'lessons',
      (select count(*) from public.lessons),
    'enrollments',
      (select count(*) from public.enrollments),
    'lessons_completed',
      (select count(*) from public.lesson_progress),
    'active_this_week',
      (select count(distinct student_id) from public.xp_events
         where created_at >= v_week),
    'xp_this_week',
      (select coalesce(sum(points), 0) from public.xp_events
         where created_at >= v_week),
    'quiz_attempts',
      (select count(*) from public.quiz_attempts),
    'ai_tutor_today',
      (select count(*) from public.ai_usage
         where feature = 'tutor' and created_at >= v_today),
    'ai_quizgen_today',
      (select count(*) from public.ai_usage
         where feature = 'quiz_gen' and created_at >= v_today),
    'ai_total',
      (select count(*) from public.ai_usage)
  );
end;
$$;

revoke execute on function public.get_admin_overview() from public, anon;
grant execute on function public.get_admin_overview() to authenticated;

-- ---------- 2. Every course with its lecturer and counts (admins only) ----------
create or replace function public.get_admin_courses()
returns table (
  course_id uuid,
  title text,
  is_published boolean,
  created_at timestamptz,
  lecturer_id uuid,
  lecturer_name text,
  lecturer_email text,
  student_count integer,
  lesson_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  return query
  select c.id,
         c.title,
         c.is_published,
         c.created_at,
         c.lecturer_id,
         coalesce(nullif(trim(p.full_name), ''), 'Unnamed'),
         p.email,
         (select count(*)::integer from public.enrollments e
            where e.course_id = c.id),
         (select count(*)::integer from public.lessons l
            join public.modules m on m.id = l.module_id
            where m.course_id = c.id)
  from public.courses c
  join public.profiles p on p.id = c.lecturer_id
  order by c.created_at desc;
end;
$$;

revoke execute on function public.get_admin_courses() from public, anon;
grant execute on function public.get_admin_courses() to authenticated;

-- ---------- 3. A course may only belong to a lecturer or an admin ----------
create or replace function public.check_course_lecturer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = new.lecturer_id and role in ('lecturer', 'admin')
  ) then
    raise exception 'A course can only belong to a lecturer or an admin';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_course_lecturer() from public, anon, authenticated;

create trigger check_course_lecturer
  before insert or update of lecturer_id on public.courses
  for each row execute function public.check_course_lecturer();