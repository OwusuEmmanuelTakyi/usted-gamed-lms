-- =========================================================
-- Migration 6: Quizzes
-- =========================================================

-- ---------- Tables ----------
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  prompt text not null check (char_length(prompt) between 3 and 300),
  options text[] not null check (array_length(options, 1) between 2 and 4),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index idx_quiz_questions_lesson on public.quiz_questions (lesson_id);

-- The correct answers live in their own table so students can never read them
create table public.quiz_answer_keys (
  question_id uuid primary key references public.quiz_questions (id) on delete cascade,
  correct_index integer not null check (correct_index between 0 and 3)
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  score integer not null,
  total integer not null,
  created_at timestamptz not null default now()
);
create index idx_quiz_attempts_student_lesson
  on public.quiz_attempts (student_id, lesson_id);

-- ---------- New badges ----------
insert into public.badges (code, name, description, icon) values
  ('quiz_ace',    'Quiz Ace',    'Get a perfect score on a quiz', '🎯'),
  ('quiz_master', 'Quiz Master', 'Pass 5 quizzes',                '🧠');

-- ---------- Helper functions used by the security rules ----------
create or replace function public.can_manage_lesson(p_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.is_admin()
    or exists (
      select 1
      from public.lessons l
      join public.modules m on m.id = l.module_id
      join public.courses c on c.id = m.course_id
      where l.id = p_lesson_id
        and c.lecturer_id = (select auth.uid())
    ),
    false
  );
$$;

create or replace function public.is_enrolled_for_lesson(p_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lessons l
    join public.modules m on m.id = l.module_id
    join public.enrollments e on e.course_id = m.course_id
    where l.id = p_lesson_id
      and e.student_id = (select auth.uid())
  );
$$;

revoke execute on function public.can_manage_lesson(uuid) from public, anon;
revoke execute on function public.is_enrolled_for_lesson(uuid) from public, anon;
grant execute on function public.can_manage_lesson(uuid) to authenticated;
grant execute on function public.is_enrolled_for_lesson(uuid) to authenticated;

-- ---------- Security rules ----------
alter table public.quiz_questions enable row level security;
alter table public.quiz_answer_keys enable row level security;
alter table public.quiz_attempts enable row level security;

-- Enrolled students and the course's lecturer can see the questions
create policy "quiz_questions_select" on public.quiz_questions
  for select to authenticated
  using (
    public.can_manage_lesson(lesson_id)
    or public.is_enrolled_for_lesson(lesson_id)
  );

create policy "quiz_questions_delete" on public.quiz_questions
  for delete to authenticated
  using (public.can_manage_lesson(lesson_id));

-- ONLY the lecturer (or an admin) can see the answers
create policy "quiz_answer_keys_select" on public.quiz_answer_keys
  for select to authenticated
  using (
    public.can_manage_lesson(
      (select q.lesson_id from public.quiz_questions q
       where q.id = quiz_answer_keys.question_id)
    )
  );

-- A student sees their own attempts; lecturers see attempts on their lessons
create policy "quiz_attempts_select" on public.quiz_attempts
  for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.can_manage_lesson(lesson_id)
  );

-- Read-only access for the app. New questions and attempts are written
-- ONLY by the two secure functions below.
grant select, delete on public.quiz_questions to authenticated;
grant select on public.quiz_answer_keys to authenticated;
grant select on public.quiz_attempts to authenticated;

-- ---------- Lecturers: add a question (atomic) ----------
create or replace function public.add_quiz_question(
  p_lesson_id uuid,
  p_prompt text,
  p_options text[],
  p_correct_index integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_pos integer;
  v_clean text[];
  v_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Not logged in';
  end if;
  if not public.can_manage_lesson(p_lesson_id) then
    raise exception 'Not allowed';
  end if;
  if p_prompt is null or char_length(trim(p_prompt)) < 3
     or char_length(trim(p_prompt)) > 300 then
    raise exception 'The question must be 3 to 300 characters';
  end if;

  v_count := coalesce(array_length(p_options, 1), 0);
  if v_count < 2 or v_count > 4 then
    raise exception 'Provide 2 to 4 options';
  end if;

  v_clean := array(
    select trim(o) from unnest(p_options) with ordinality as t(o, i) order by i
  );
  if exists (
    select 1 from unnest(v_clean) o
    where char_length(o) = 0 or char_length(o) > 150
  ) then
    raise exception 'Each option must be 1 to 150 characters';
  end if;

  if p_correct_index is null or p_correct_index < 0 or p_correct_index >= v_count then
    raise exception 'The correct answer must be one of the options';
  end if;

  select count(*), coalesce(max(position), 0) + 1
  into v_count, v_pos
  from public.quiz_questions where lesson_id = p_lesson_id;
  if v_count >= 10 then
    raise exception 'A quiz can have at most 10 questions';
  end if;

  insert into public.quiz_questions (lesson_id, prompt, options, position)
  values (p_lesson_id, trim(p_prompt), v_clean, v_pos)
  returning id into v_id;

  insert into public.quiz_answer_keys (question_id, correct_index)
  values (v_id, p_correct_index);

  return v_id;
end;
$$;

revoke execute on function public.add_quiz_question(uuid, text, text[], integer) from public, anon;
grant execute on function public.add_quiz_question(uuid, text, text[], integer) to authenticated;

-- ---------- Students: submit a quiz ----------
-- p_answers looks like {"<question id>": 2, "<question id>": 0}
create or replace function public.submit_quiz(p_lesson_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_today date := (now() at time zone 'Africa/Accra')::date;
  q record;
  v_given integer;
  v_ok boolean;
  v_total integer := 0;
  v_score integer := 0;
  v_passed boolean;
  v_perfect boolean;
  v_results jsonb := '[]'::jsonb;
  v_gained integer := 0;
  v_old_xp integer;
  v_old_level integer;
  v_streak integer;
  v_longest integer;
  v_last date;
  v_new_xp integer;
  v_new_level integer;
  v_passes integer;
  v_codes text[] := '{}';
  v_code text;
  v_badge jsonb;
  v_new_badges jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'Not logged in';
  end if;
  if not public.is_enrolled_for_lesson(p_lesson_id) then
    raise exception 'You are not enrolled in this course';
  end if;
  if jsonb_typeof(p_answers) is distinct from 'object' then
    raise exception 'Invalid answers';
  end if;

  -- Mark every question
  for q in
    select qq.id, k.correct_index
    from public.quiz_questions qq
    join public.quiz_answer_keys k on k.question_id = qq.id
    where qq.lesson_id = p_lesson_id
    order by qq.position
  loop
    v_total := v_total + 1;
    begin
      v_given := (p_answers ->> q.id::text)::integer;
    exception when others then
      v_given := null;
    end;
    v_ok := v_given is not null and v_given = q.correct_index;
    if v_ok then
      v_score := v_score + 1;
    end if;
    v_results := v_results || jsonb_build_array(jsonb_build_object(
      'question_id', q.id, 'correct', v_ok, 'correct_index', q.correct_index
    ));
  end loop;

  if v_total = 0 then
    raise exception 'This lesson has no quiz';
  end if;

  v_passed := v_score * 100 >= 60 * v_total;
  v_perfect := v_score = v_total;

  insert into public.quiz_attempts (student_id, lesson_id, score, total)
  values (v_user, p_lesson_id, v_score, v_total);

  -- Make sure a stats row exists, then lock it while we update it
  insert into public.student_stats (student_id) values (v_user)
  on conflict (student_id) do nothing;

  select total_xp, level, current_streak, longest_streak, last_active_date
  into v_old_xp, v_old_level, v_streak, v_longest, v_last
  from public.student_stats
  where student_id = v_user
  for update;

  -- Rewards are paid once per lesson, however many times the quiz is retaken
  if v_passed then
    insert into public.xp_events (student_id, action, points, ref_id)
    values (v_user, 'quiz_pass', 20, p_lesson_id)
    on conflict (student_id, action, ref_id) do nothing;
    if found then v_gained := v_gained + 20; end if;
  end if;

  if v_perfect then
    insert into public.xp_events (student_id, action, points, ref_id)
    values (v_user, 'quiz_perfect', 10, p_lesson_id)
    on conflict (student_id, action, ref_id) do nothing;
    if found then v_gained := v_gained + 10; end if;
  end if;

  -- Daily streak
  if v_last is null or v_last < v_today - 1 then
    v_streak := 1;
  elsif v_last = v_today - 1 then
    v_streak := v_streak + 1;
  end if;

  v_new_xp := v_old_xp + v_gained;
  v_new_level := floor(sqrt(v_new_xp / 25.0))::integer + 1;

  update public.student_stats
  set total_xp = v_new_xp,
      level = v_new_level,
      current_streak = v_streak,
      longest_streak = greatest(v_longest, v_streak),
      last_active_date = v_today,
      updated_at = now()
  where student_id = v_user;

  -- Badges
  select count(*) into v_passes
  from public.xp_events
  where student_id = v_user and action = 'quiz_pass';

  if v_perfect then v_codes := v_codes || 'quiz_ace'; end if;
  if v_passes >= 5 then v_codes := v_codes || 'quiz_master'; end if;
  if v_streak >= 3 then v_codes := v_codes || 'streak_3'; end if;
  if v_streak >= 7 then v_codes := v_codes || 'streak_7'; end if;
  if v_new_xp >= 100 then v_codes := v_codes || 'xp_100'; end if;
  if v_new_level >= 5 then v_codes := v_codes || 'level_5'; end if;

  foreach v_code in array v_codes loop
    v_badge := public.award_badge(v_user, v_code);
    if v_badge is not null then
      v_new_badges := v_new_badges || jsonb_build_array(v_badge);
    end if;
  end loop;

  return jsonb_build_object(
    'score', v_score,
    'total', v_total,
    'passed', v_passed,
    'perfect', v_perfect,
    'xp_gained', v_gained,
    'total_xp', v_new_xp,
    'level', v_new_level,
    'leveled_up', v_new_level > v_old_level,
    'streak', v_streak,
    'new_badges', v_new_badges,
    'results', v_results
  );
end;
$$;

revoke execute on function public.submit_quiz(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz(uuid, jsonb) to authenticated;