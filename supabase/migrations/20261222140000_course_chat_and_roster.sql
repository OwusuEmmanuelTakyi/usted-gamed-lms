-- =========================================================
-- Migration: Course roster details + student/lecturer chat
-- =========================================================

-- ---------- 0. Columns this migration reads ----------
-- Normally added by 20261222120000_student_ids_and_emails.sql. Repeated
-- here (harmless if they exist) so this file works on its own too.
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists student_id text;

-- ---------- 1. Roster: add student ID and email ----------
-- Lecturers still can't read the profiles table directly. This function
-- (only for the course's lecturer or an admin) returns what they need.
drop function if exists public.get_course_students(uuid);

create function public.get_course_students(p_course_id uuid)
returns table (
  student_id uuid,
  full_name text,
  student_number text,
  email text,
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
         p.student_id,
         coalesce(p.email, u.email),
         e.enrolled_at,
         coalesce(d.n, 0),
         (select t.n from totals t),
         greatest(d.last_at, q.last_at),
         q.avg_pct,
         coalesce(s.total_xp, 0)
  from public.enrollments e
  join public.profiles p on p.id = e.student_id
  left join auth.users u on u.id = e.student_id
  left join done d on d.student_id = e.student_id
  left join quiz q on q.student_id = e.student_id
  left join public.student_stats s on s.student_id = e.student_id
  where e.course_id = p_course_id
  order by greatest(d.last_at, q.last_at) desc nulls last, p.full_name;
end;
$$;

revoke execute on function public.get_course_students(uuid) from public, anon;
grant execute on function public.get_course_students(uuid) to authenticated;

-- ---------- 2. Chat tables ----------
-- Named course_* because this Supabase project also hosts another app
-- with its own (different) public.conversations and public.messages.
-- Those are left untouched.
-- One conversation per student per course. The other side is whoever
-- lectures the course right now, so reassigning a course hands its
-- conversations to the new lecturer.
create table if not exists public.course_conversations (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  unique (course_id, student_id)
);

create table if not exists public.course_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.course_conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists idx_course_conversations_student on public.course_conversations (student_id);
create index if not exists idx_course_conversations_course on public.course_conversations (course_id);
create index if not exists idx_course_messages_conversation on public.course_messages (conversation_id, created_at);
create index if not exists idx_course_messages_unread on public.course_messages (conversation_id)
  where read_at is null;

alter table public.course_conversations enable row level security;
alter table public.course_messages enable row level security;

-- ---------- 3. Who is in a conversation ----------
create or replace function public.is_course_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.course_conversations c
    join public.courses co on co.id = c.course_id
    where c.id = p_conversation_id
      and (c.student_id = (select auth.uid())
           or co.lecturer_id = (select auth.uid()))
  );
$$;

revoke execute on function public.is_course_conversation_member(uuid) from public, anon;
grant execute on function public.is_course_conversation_member(uuid) to authenticated;

-- ---------- 4. Access rules: only the two people in it ----------
drop policy if exists "course_conversations_select_member" on public.course_conversations;
create policy "course_conversations_select_member"
  on public.course_conversations for select to authenticated
  using (public.is_course_conversation_member(id));

drop policy if exists "course_messages_select_member" on public.course_messages;
create policy "course_messages_select_member"
  on public.course_messages for select to authenticated
  using (public.is_course_conversation_member(conversation_id));

-- You can only post as yourself, into your own conversation, as unread.
drop policy if exists "course_messages_insert_member" on public.course_messages;
create policy "course_messages_insert_member"
  on public.course_messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and read_at is null
    and public.is_course_conversation_member(conversation_id)
  );

-- Conversations are created and marked read only through the functions
-- below, so there are no insert/update/delete rules for them here.
grant select on public.course_conversations to authenticated;
grant select, insert on public.course_messages to authenticated;

-- ---------- 5. Keep the inbox sorted by latest message ----------
create or replace function public.course_touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.course_conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

revoke execute on function public.course_touch_conversation() from public, anon, authenticated;

drop trigger if exists course_touch_conversation on public.course_messages;
create trigger course_touch_conversation
  after insert on public.course_messages
  for each row execute function public.course_touch_conversation();

-- ---------- 6. Start (or reopen) a conversation ----------
-- A student calls it with just the course. A lecturer passes the student.
create or replace function public.start_course_conversation(
  p_course_id uuid,
  p_student_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_student uuid;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Not logged in';
  end if;

  if p_student_id is null then
    v_student := v_uid;
  else
    if not exists (
      select 1 from public.courses
      where id = p_course_id and lecturer_id = v_uid
    ) then
      raise exception 'Only this course''s lecturer can message its students';
    end if;
    v_student := p_student_id;
  end if;

  if not exists (
    select 1 from public.enrollments
    where course_id = p_course_id and student_id = v_student
  ) then
    raise exception 'The student is not enrolled in this course';
  end if;

  insert into public.course_conversations (course_id, student_id)
  values (p_course_id, v_student)
  on conflict (course_id, student_id) do nothing;

  select id into v_id
  from public.course_conversations
  where course_id = p_course_id and student_id = v_student;

  return v_id;
end;
$$;

revoke execute on function public.start_course_conversation(uuid, uuid) from public, anon;
grant execute on function public.start_course_conversation(uuid, uuid) to authenticated;

-- ---------- 7. Mark the other person's messages as read ----------
create or replace function public.mark_course_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_conversation_member(p_conversation_id) then
    raise exception 'Not allowed';
  end if;

  update public.course_messages
  set read_at = now()
  where conversation_id = p_conversation_id
    and sender_id <> (select auth.uid())
    and read_at is null;
end;
$$;

revoke execute on function public.mark_course_conversation_read(uuid) from public, anon;
grant execute on function public.mark_course_conversation_read(uuid) to authenticated;

-- ---------- 8. Inbox: my conversations with names and unread counts ----------
create or replace function public.get_my_course_conversations(
  p_conversation_id uuid default null
)
returns table (
  conversation_id uuid,
  course_id uuid,
  course_title text,
  student_id uuid,
  student_name text,
  student_number text,
  lecturer_id uuid,
  lecturer_name text,
  last_message text,
  last_sender_id uuid,
  last_message_at timestamptz,
  unread_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         co.id,
         co.title,
         c.student_id,
         coalesce(nullif(trim(sp.full_name), ''), 'Student'),
         sp.student_id,
         co.lecturer_id,
         coalesce(nullif(trim(lp.full_name), ''), 'Lecturer'),
         lm.body,
         lm.sender_id,
         c.last_message_at,
         (select count(*)::integer from public.course_messages m
            where m.conversation_id = c.id
              and m.read_at is null
              and m.sender_id <> (select auth.uid()))
  from public.course_conversations c
  join public.courses co on co.id = c.course_id
  join public.profiles sp on sp.id = c.student_id
  join public.profiles lp on lp.id = co.lecturer_id
  left join lateral (
    select m.body, m.sender_id
    from public.course_messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) lm on true
  where (c.student_id = (select auth.uid())
         or co.lecturer_id = (select auth.uid()))
    and (p_conversation_id is null or c.id = p_conversation_id)
  order by c.last_message_at desc;
$$;

revoke execute on function public.get_my_course_conversations(uuid) from public, anon;
grant execute on function public.get_my_course_conversations(uuid) to authenticated;

create or replace function public.get_course_unread_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.course_messages m
  join public.course_conversations c on c.id = m.conversation_id
  join public.courses co on co.id = c.course_id
  where m.read_at is null
    and m.sender_id <> (select auth.uid())
    and (c.student_id = (select auth.uid())
         or co.lecturer_id = (select auth.uid()));
$$;

revoke execute on function public.get_course_unread_count() from public, anon;
grant execute on function public.get_course_unread_count() to authenticated;

-- ---------- 9. Live updates ----------
-- Supabase Realtime only streams tables in this publication. It still
-- applies the select rules above, so people only hear their own chats.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'course_messages'
  ) then
    alter publication supabase_realtime add table public.course_messages;
  end if;
end;
$$;
