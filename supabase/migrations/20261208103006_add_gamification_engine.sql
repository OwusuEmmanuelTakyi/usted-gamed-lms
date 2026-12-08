-- =========================================================
-- Migration 5: Gamification engine (XP, levels, streaks, badges, leaderboard)
-- =========================================================

-- ---------- Tables ----------
create table public.student_stats (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  total_xp integer not null default 0,
  level integer not null default 1,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date date,
  updated_at timestamptz not null default now()
);

-- Every XP award is logged here. The unique rule stops the same reward
-- (for example the same lesson) from ever being paid twice.
create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  points integer not null,
  ref_id uuid,
  created_at timestamptz not null default now(),
  unique (student_id, action, ref_id)
);
create index idx_xp_events_student on public.xp_events (student_id);
create index idx_xp_events_created on public.xp_events (created_at);

create table public.badges (
  code text primary key,
  name text not null,
  description text not null,
  icon text not null
);

create table public.user_badges (
  student_id uuid not null references public.profiles (id) on delete cascade,
  badge_code text not null references public.badges (code) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (student_id, badge_code)
);

-- ---------- Seed the 7 badges ----------
insert into public.badges (code, name, description, icon) values
  ('first_lesson',    'First Steps',      'Complete your first lesson', '🌱'),
  ('lessons_10',      'Bookworm',         'Complete 10 lessons',        '📚'),
  ('streak_3',        'On a Roll',        'Learn 3 days in a row',      '🔥'),
  ('streak_7',        'Week Warrior',     'Learn 7 days in a row',      '⚡'),
  ('xp_100',          'Century',          'Earn 100 XP',                '💯'),
  ('level_5',         'High Flyer',       'Reach level 5',              '🚀'),
  ('course_complete', 'Course Champion',  'Finish a whole course',      '🏆');

-- ---------- Security: read-only for students ----------
alter table public.student_stats enable row level security;
alter table public.xp_events enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;

create policy "stats_select_own_or_admin" on public.student_stats
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());

create policy "xp_events_select_own_or_admin" on public.xp_events
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());

create policy "badges_select_all" on public.badges
  for select to authenticated using (true);

create policy "user_badges_select_own_or_admin" on public.user_badges
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());

-- Students can only READ these tables. Only the functions below can write.
grant select on public.student_stats, public.xp_events,
                public.badges, public.user_badges to authenticated;

-- Progress is now recorded only by complete_lesson(), so nobody can
-- insert or delete progress rows directly.
revoke insert, delete on public.lesson_progress from authenticated;

-- ---------- Helper: give one badge (internal only) ----------
create or replace function public.award_badge(p_user uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_badge public.badges;
begin
  insert into public.user_badges (student_id, badge_code)
  values (p_user, p_code)
  on conflict do nothing;

  if not found then
    return null;  -- already had this badge
  end if;

  select * into v_badge from public.badges where code = p_code;
  return jsonb_build_object(
    'code', v_badge.code,
    'name', v_badge.name,
    'icon', v_badge.icon,
    'description', v_badge.description
  );
end;
$$;

revoke execute on function public.award_badge(uuid, text) from public, anon, authenticated;

-- ---------- The main function: complete a lesson ----------
create or replace function public.complete_lesson(p_lesson_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_today date := (now() at time zone 'Africa/Accra')::date;
  v_course_id uuid;
  v_old_xp integer;
  v_old_level integer;
  v_streak integer;
  v_longest integer;
  v_last date;
  v_xp_gained integer := 0;
  v_new_xp integer;
  v_new_level integer;
  v_total_lessons integer;
  v_done_in_course integer;
  v_done_overall integer;
  v_course_done boolean := false;
  v_codes text[] := '{}';
  v_code text;
  v_badge jsonb;
  v_new_badges jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'Not logged in';
  end if;

  -- Which course does this lesson belong to?
  select m.course_id into v_course_id
  from public.lessons l
  join public.modules m on m.id = l.module_id
  where l.id = p_lesson_id;

  if v_course_id is null then
    raise exception 'Lesson not found';
  end if;

  -- The student must be enrolled
  if not exists (
    select 1 from public.enrollments e
    where e.student_id = v_user and e.course_id = v_course_id
  ) then
    raise exception 'You are not enrolled in this course';
  end if;

  -- Make sure a stats row exists, then lock it while we update it
  insert into public.student_stats (student_id) values (v_user)
  on conflict (student_id) do nothing;

  select total_xp, level, current_streak, longest_streak, last_active_date
  into v_old_xp, v_old_level, v_streak, v_longest, v_last
  from public.student_stats
  where student_id = v_user
  for update;

  -- Record the progress (safe to repeat)
  insert into public.lesson_progress (student_id, lesson_id)
  values (v_user, p_lesson_id)
  on conflict (student_id, lesson_id) do nothing;

  -- Pay the lesson XP once. If it was already paid, stop here.
  insert into public.xp_events (student_id, action, points, ref_id)
  values (v_user, 'lesson_complete', 10, p_lesson_id)
  on conflict (student_id, action, ref_id) do nothing;

  if not found then
    return jsonb_build_object(
      'already_done', true, 'xp_gained', 0, 'total_xp', v_old_xp,
      'level', v_old_level, 'leveled_up', false, 'streak', v_streak,
      'course_completed', false, 'new_badges', '[]'::jsonb
    );
  end if;

  v_xp_gained := 10;

  -- Update the daily streak
  if v_last is null or v_last < v_today - 1 then
    v_streak := 1;                 -- first day, or the streak was broken
  elsif v_last = v_today - 1 then
    v_streak := v_streak + 1;      -- learned yesterday too: streak grows
  end if;                          -- learned earlier today: unchanged

  -- Did this lesson finish the whole course?
  select count(*) into v_total_lessons
  from public.lessons l
  join public.modules m on m.id = l.module_id
  where m.course_id = v_course_id;

  select count(*) into v_done_in_course
  from public.lesson_progress lp
  join public.lessons l on l.id = lp.lesson_id
  join public.modules m on m.id = l.module_id
  where lp.student_id = v_user and m.course_id = v_course_id;

  if v_total_lessons > 0 and v_done_in_course >= v_total_lessons then
    insert into public.xp_events (student_id, action, points, ref_id)
    values (v_user, 'course_complete', 50, v_course_id)
    on conflict (student_id, action, ref_id) do nothing;

    if found then
      v_xp_gained := v_xp_gained + 50;
      v_course_done := true;
    end if;
  end if;

  -- New totals and level (level = floor(sqrt(xp / 25)) + 1)
  v_new_xp := v_old_xp + v_xp_gained;
  v_new_level := floor(sqrt(v_new_xp / 25.0))::integer + 1;

  update public.student_stats
  set total_xp = v_new_xp,
      level = v_new_level,
      current_streak = v_streak,
      longest_streak = greatest(v_longest, v_streak),
      last_active_date = v_today,
      updated_at = now()
  where student_id = v_user;

  -- Which badges are now earned?
  select count(*) into v_done_overall
  from public.lesson_progress where student_id = v_user;

  if v_done_overall >= 1 then v_codes := v_codes || 'first_lesson'; end if;
  if v_done_overall >= 10 then v_codes := v_codes || 'lessons_10'; end if;
  if v_streak >= 3 then v_codes := v_codes || 'streak_3'; end if;
  if v_streak >= 7 then v_codes := v_codes || 'streak_7'; end if;
  if v_new_xp >= 100 then v_codes := v_codes || 'xp_100'; end if;
  if v_new_level >= 5 then v_codes := v_codes || 'level_5'; end if;
  if v_course_done then v_codes := v_codes || 'course_complete'; end if;

  foreach v_code in array v_codes loop
    v_badge := public.award_badge(v_user, v_code);
    if v_badge is not null then
      v_new_badges := v_new_badges || jsonb_build_array(v_badge);
    end if;
  end loop;

  return jsonb_build_object(
    'already_done', false,
    'xp_gained', v_xp_gained,
    'total_xp', v_new_xp,
    'level', v_new_level,
    'leveled_up', v_new_level > v_old_level,
    'streak', v_streak,
    'course_completed', v_course_done,
    'new_badges', v_new_badges
  );
end;
$$;

revoke execute on function public.complete_lesson(uuid) from public, anon;
grant execute on function public.complete_lesson(uuid) to authenticated;

-- ---------- Leaderboard ----------
-- Shows first name + last initial only. Always includes the current user,
-- even when they are outside the top list.
create or replace function public.get_leaderboard(
  p_period text default 'week',
  p_limit integer default 10
)
returns table (rank bigint, display_name text, xp bigint, is_me boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_week_start timestamptz :=
    date_trunc('week', now() at time zone 'Africa/Accra') at time zone 'Africa/Accra';
begin
  if v_me is null then
    raise exception 'Not logged in';
  end if;
  if p_period not in ('week', 'all') then
    raise exception 'Invalid period';
  end if;
  p_limit := least(greatest(p_limit, 1), 50);

  return query
  with totals as (
    select e.student_id, sum(e.points)::bigint as total
    from public.xp_events e
    where p_period = 'all' or e.created_at >= v_week_start
    group by e.student_id
  ),
  ranked as (
    select t.student_id, t.total, p.full_name,
           rank() over (order by t.total desc) as rnk
    from totals t
    join public.profiles p on p.id = t.student_id
    where p.role = 'student'
  )
  select r.rnk,
         case
           when nullif(trim(r.full_name), '') is null then 'Student'
           when position(' ' in trim(r.full_name)) = 0 then trim(r.full_name)
           else split_part(trim(r.full_name), ' ', 1) || ' '
                || left(split_part(trim(r.full_name), ' ', 2), 1) || '.'
         end,
         r.total,
         (r.student_id = v_me)
  from ranked r
  where r.rnk <= p_limit or r.student_id = v_me
  order by r.rnk, r.total desc;
end;
$$;

revoke execute on function public.get_leaderboard(text, integer) from public, anon;
grant execute on function public.get_leaderboard(text, integer) to authenticated;