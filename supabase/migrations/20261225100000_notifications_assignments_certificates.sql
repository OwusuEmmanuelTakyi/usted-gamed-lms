-- =========================================================
-- Notifications, assignments and certificates
-- =========================================================
-- Everything here is named course_* because this Supabase project also
-- hosts another app that owns public.notifications, notify_user() and
-- other generic names. Those are left untouched.
-- Safe to run more than once.

-- ---------- 0. Shared helpers ----------

-- Lecturer of the course, or an admin.
create or replace function public.course_is_manager(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.courses c
    where c.id = p_course_id and c.lecturer_id = (select auth.uid())
  ) or public.is_admin();
$$;

-- Enrolled in the course.
create or replace function public.course_is_student(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.enrollments e
    where e.course_id = p_course_id and e.student_id = (select auth.uid())
  );
$$;

revoke execute on function public.course_is_manager(uuid) from public, anon;
revoke execute on function public.course_is_student(uuid) from public, anon;
grant execute on function public.course_is_manager(uuid) to authenticated;
grant execute on function public.course_is_student(uuid) to authenticated;

-- Add XP outside lessons (paid once per action + ref). Internal only.
create or replace function public.course_add_xp(
  p_user uuid, p_action text, p_points integer, p_ref uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_xp integer;
begin
  insert into public.xp_events (student_id, action, points, ref_id)
  values (p_user, p_action, p_points, p_ref)
  on conflict (student_id, action, ref_id) do nothing;

  if not found then
    return 0;
  end if;

  insert into public.student_stats (student_id) values (p_user)
  on conflict (student_id) do nothing;

  update public.student_stats
  set total_xp = total_xp + p_points,
      level = floor(sqrt((total_xp + p_points) / 25.0))::integer + 1,
      updated_at = now()
  where student_id = p_user
  returning total_xp into v_xp;

  if v_xp >= 100 then
    perform public.award_badge(p_user, 'xp_100');
  end if;

  return p_points;
end;
$$;

revoke execute on function public.course_add_xp(uuid, text, integer, uuid)
  from public, anon, authenticated;

-- =========================================================
-- 1. NOTIFICATIONS
-- =========================================================
create table if not exists public.course_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in (
    'message', 'assignment_new', 'assignment_submitted',
    'assignment_graded', 'certificate'
  )),
  title text not null check (char_length(title) between 1 and 200),
  body text check (char_length(body) <= 500),
  link text check (link like '/%'),
  ref_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists idx_course_notifications_user
  on public.course_notifications (user_id, created_at desc);
create index if not exists idx_course_notifications_unread
  on public.course_notifications (user_id) where read_at is null;

alter table public.course_notifications enable row level security;

drop policy if exists "course_notifications_select_own" on public.course_notifications;
create policy "course_notifications_select_own"
  on public.course_notifications for select to authenticated
  using (user_id = (select auth.uid()));

-- Read only. Rows are written by the functions below.
grant select on public.course_notifications to authenticated;

-- Send one notification. If the same thing (kind + ref) is already
-- waiting unread, refresh it instead of stacking duplicates.
create or replace function public.course_notify(
  p_user uuid, p_kind text, p_title text, p_body text, p_link text, p_ref uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null then
    return;
  end if;

  update public.course_notifications
  set title = left(p_title, 200),
      body = left(p_body, 500),
      link = p_link,
      created_at = now()
  where user_id = p_user
    and kind = p_kind
    and ref_id is not distinct from p_ref
    and read_at is null;

  if not found then
    insert into public.course_notifications (user_id, kind, title, body, link, ref_id)
    values (p_user, p_kind, left(p_title, 200), left(p_body, 500), p_link, p_ref);
  end if;
end;
$$;

revoke execute on function public.course_notify(uuid, text, text, text, text, uuid)
  from public, anon, authenticated;

create or replace function public.get_course_notification_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.course_notifications
  where user_id = (select auth.uid()) and read_at is null;
$$;

-- Mark some (p_ids) or all (null) of your notifications as read.
create or replace function public.mark_course_notifications_read(p_ids uuid[] default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.course_notifications
  set read_at = now()
  where user_id = (select auth.uid())
    and read_at is null
    and (p_ids is null or id = any (p_ids));
$$;

revoke execute on function public.get_course_notification_count() from public, anon;
revoke execute on function public.mark_course_notifications_read(uuid[]) from public, anon;
grant execute on function public.get_course_notification_count() to authenticated;
grant execute on function public.mark_course_notifications_read(uuid[]) to authenticated;

-- ---------- Chat messages -> notify the other person ----------
create or replace function public.course_notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student uuid;
  v_lecturer uuid;
  v_course_title text;
  v_sender_name text;
begin
  select c.student_id, co.lecturer_id, co.title
  into v_student, v_lecturer, v_course_title
  from public.course_conversations c
  join public.courses co on co.id = c.course_id
  where c.id = new.conversation_id;

  select coalesce(nullif(btrim(full_name), ''), 'Someone')
  into v_sender_name
  from public.profiles where id = new.sender_id;

  if new.sender_id = v_student then
    perform public.course_notify(
      v_lecturer, 'message',
      v_sender_name || ' sent you a message',
      v_course_title || ': ' || left(new.body, 140),
      '/lecturer/messages/' || new.conversation_id,
      new.conversation_id
    );
  else
    perform public.course_notify(
      v_student, 'message',
      v_sender_name || ' replied',
      v_course_title || ': ' || left(new.body, 140),
      '/messages/' || new.conversation_id,
      new.conversation_id
    );
  end if;
  return new;
end;
$$;

revoke execute on function public.course_notify_new_message() from public, anon, authenticated;

drop trigger if exists course_notify_new_message on public.course_messages;
create trigger course_notify_new_message
  after insert on public.course_messages
  for each row execute function public.course_notify_new_message();

-- Reading the conversation clears its message notification.
create or replace function public.course_clear_message_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.course_notifications
  set read_at = now()
  where user_id = (select auth.uid())
    and kind = 'message'
    and ref_id = new.conversation_id
    and read_at is null;
  return new;
end;
$$;

revoke execute on function public.course_clear_message_notification() from public, anon, authenticated;

drop trigger if exists course_clear_message_notification on public.course_messages;
create trigger course_clear_message_notification
  after update of read_at on public.course_messages
  for each row
  when (old.read_at is null and new.read_at is not null)
  execute function public.course_clear_message_notification();

-- =========================================================
-- 2. ASSIGNMENTS
-- =========================================================
create table if not exists public.course_assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  instructions text check (char_length(instructions) <= 10000),
  due_at timestamptz,
  max_points integer not null default 100 check (max_points between 1 and 1000),
  allow_late boolean not null default true,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.course_assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  body text check (char_length(body) <= 20000),
  file_path text,
  file_name text check (char_length(file_name) <= 255),
  file_size integer check (file_size >= 0),
  submitted_at timestamptz not null default now(),
  grade integer check (grade >= 0),
  feedback text check (char_length(feedback) <= 5000),
  graded_at timestamptz,
  graded_by uuid references public.profiles (id) on delete set null,
  unique (assignment_id, student_id),
  check (body is not null or file_path is not null)
);

create index if not exists idx_course_assignments_course
  on public.course_assignments (course_id, due_at);
create index if not exists idx_course_submissions_assignment
  on public.course_assignment_submissions (assignment_id);
create index if not exists idx_course_submissions_student
  on public.course_assignment_submissions (student_id);

drop trigger if exists set_updated_at on public.course_assignments;
create trigger set_updated_at before update on public.course_assignments
  for each row execute function public.set_updated_at();

alter table public.course_assignments enable row level security;
alter table public.course_assignment_submissions enable row level security;

create or replace function public.course_assignment_course(p_assignment_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select course_id from public.course_assignments where id = p_assignment_id;
$$;

revoke execute on function public.course_assignment_course(uuid) from public, anon;
grant execute on function public.course_assignment_course(uuid) to authenticated;

-- Lecturers manage their course's assignments; enrolled students see
-- the published ones.
drop policy if exists "course_assignments_select" on public.course_assignments;
create policy "course_assignments_select"
  on public.course_assignments for select to authenticated
  using (
    public.course_is_manager(course_id)
    or (is_published and public.course_is_student(course_id))
  );

drop policy if exists "course_assignments_insert" on public.course_assignments;
create policy "course_assignments_insert"
  on public.course_assignments for insert to authenticated
  with check (public.course_is_manager(course_id));

drop policy if exists "course_assignments_update" on public.course_assignments;
create policy "course_assignments_update"
  on public.course_assignments for update to authenticated
  using (public.course_is_manager(course_id))
  with check (public.course_is_manager(course_id));

drop policy if exists "course_assignments_delete" on public.course_assignments;
create policy "course_assignments_delete"
  on public.course_assignments for delete to authenticated
  using (public.course_is_manager(course_id));

-- Students see their own work; the lecturer sees everyone's.
drop policy if exists "course_submissions_select" on public.course_assignment_submissions;
create policy "course_submissions_select"
  on public.course_assignment_submissions for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.course_is_manager(public.course_assignment_course(assignment_id))
  );

grant select, insert, update, delete on public.course_assignments to authenticated;
-- Submissions are written only through the functions below.
grant select on public.course_assignment_submissions to authenticated;

-- Tell students when an assignment is published.
create or replace function public.course_notify_assignment_published()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_title text;
  v_due text;
begin
  if not new.is_published or (tg_op = 'UPDATE' and old.is_published) then
    return new;
  end if;

  select title into v_course_title from public.courses where id = new.course_id;
  v_due := case
    when new.due_at is null then 'No deadline'
    else 'Due ' || to_char(new.due_at at time zone 'Africa/Accra', 'Dy DD Mon, HH24:MI')
  end;

  perform public.course_notify(
    e.student_id, 'assignment_new',
    'New assignment: ' || new.title,
    v_course_title || ' · ' || v_due,
    '/courses/' || new.course_id || '/assignments/' || new.id,
    new.id
  )
  from public.enrollments e
  where e.course_id = new.course_id;

  return new;
end;
$$;

revoke execute on function public.course_notify_assignment_published() from public, anon, authenticated;

drop trigger if exists course_notify_assignment_published on public.course_assignments;
create trigger course_notify_assignment_published
  after insert or update of is_published on public.course_assignments
  for each row execute function public.course_notify_assignment_published();

-- Hand in (or replace) your work. Allowed until it has been graded.
create or replace function public.submit_course_assignment(
  p_assignment_id uuid,
  p_body text,
  p_file_path text default null,
  p_file_name text default null,
  p_file_size integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_assignment public.course_assignments;
  v_existing public.course_assignment_submissions;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_id uuid;
  v_on_time boolean;
  v_xp integer := 0;
  v_waiting integer;
  v_lecturer uuid;
  v_old_file text;
begin
  if v_user is null then
    raise exception 'Not logged in';
  end if;

  select * into v_assignment from public.course_assignments where id = p_assignment_id;
  if v_assignment.id is null or not v_assignment.is_published then
    raise exception 'Assignment not found';
  end if;

  if not exists (
    select 1 from public.enrollments
    where student_id = v_user and course_id = v_assignment.course_id
  ) then
    raise exception 'You are not enrolled in this course';
  end if;

  v_on_time := v_assignment.due_at is null or now() <= v_assignment.due_at;
  if not v_on_time and not v_assignment.allow_late then
    raise exception 'The deadline has passed';
  end if;

  if p_file_path is not null
     and p_file_path not like p_assignment_id::text || '/' || v_user::text || '/%' then
    raise exception 'Invalid file';
  end if;

  if v_body is null and p_file_path is null then
    raise exception 'Write an answer or attach a file';
  end if;

  select * into v_existing from public.course_assignment_submissions
  where assignment_id = p_assignment_id and student_id = v_user
  for update;

  if v_existing.graded_at is not null then
    raise exception 'This work has already been graded';
  end if;

  v_old_file := v_existing.file_path;

  insert into public.course_assignment_submissions
    (assignment_id, student_id, body, file_path, file_name, file_size, submitted_at)
  values
    (p_assignment_id, v_user, v_body, p_file_path,
     left(p_file_name, 255), p_file_size, now())
  on conflict (assignment_id, student_id) do update
    set body = excluded.body,
        file_path = excluded.file_path,
        file_name = excluded.file_name,
        file_size = excluded.file_size,
        submitted_at = now()
  returning id into v_id;

  if v_on_time then
    v_xp := public.course_add_xp(v_user, 'assignment_submit', 15, p_assignment_id);
  end if;

  select lecturer_id into v_lecturer from public.courses where id = v_assignment.course_id;
  select count(*) into v_waiting
  from public.course_assignment_submissions
  where assignment_id = p_assignment_id and graded_at is null;

  perform public.course_notify(
    v_lecturer, 'assignment_submitted',
    'New work for ' || v_assignment.title,
    v_waiting || case when v_waiting = 1 then ' submission' else ' submissions' end
      || ' waiting to be graded',
    '/lecturer/courses/' || v_assignment.course_id || '/assignments/' || p_assignment_id,
    p_assignment_id
  );

  return jsonb_build_object(
    'id', v_id,
    'on_time', v_on_time,
    'xp_gained', v_xp,
    'replaced_file', case
      when v_old_file is distinct from p_file_path then v_old_file
    end
  );
end;
$$;

revoke execute on function public.submit_course_assignment(uuid, text, text, text, integer) from public, anon;
grant execute on function public.submit_course_assignment(uuid, text, text, text, integer) to authenticated;

-- Grade (or re-grade) a submission.
create or replace function public.grade_course_submission(
  p_submission_id uuid, p_grade integer, p_feedback text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub public.course_assignment_submissions;
  v_assignment public.course_assignments;
  v_course_title text;
begin
  select * into v_sub from public.course_assignment_submissions where id = p_submission_id;
  if v_sub.id is null then
    raise exception 'Submission not found';
  end if;

  select * into v_assignment from public.course_assignments where id = v_sub.assignment_id;
  if not public.course_is_manager(v_assignment.course_id) then
    raise exception 'Not allowed';
  end if;

  if p_grade is null or p_grade < 0 or p_grade > v_assignment.max_points then
    raise exception 'Grade must be between 0 and %', v_assignment.max_points;
  end if;

  update public.course_assignment_submissions
  set grade = p_grade,
      feedback = nullif(btrim(coalesce(p_feedback, '')), ''),
      graded_at = now(),
      graded_by = (select auth.uid())
  where id = p_submission_id;

  select title into v_course_title from public.courses where id = v_assignment.course_id;

  perform public.course_notify(
    v_sub.student_id, 'assignment_graded',
    'Graded: ' || v_assignment.title,
    v_course_title || ' · ' || p_grade || '/' || v_assignment.max_points,
    '/courses/' || v_assignment.course_id || '/assignments/' || v_assignment.id,
    v_sub.id
  );
end;
$$;

revoke execute on function public.grade_course_submission(uuid, integer, text) from public, anon;
grant execute on function public.grade_course_submission(uuid, integer, text) to authenticated;

-- ---------- File storage for submissions ----------
-- Private bucket, 10 MB per file. Path: <assignment>/<student>/<file>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-assignment-files', 'course-assignment-files', false, 10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/png',
    'image/jpeg',
    'application/zip',
    'application/x-zip-compressed'
  ]
)
on conflict (id) do nothing;

-- Can the signed-in user upload to this path?
create or replace function public.course_can_upload_submission_file(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_parts text[] := string_to_array(p_name, '/');
  v_assignment uuid;
begin
  if array_length(v_parts, 1) <> 3
     or v_parts[1] !~ '^[0-9a-f-]{36}$'
     or v_parts[2] <> (select auth.uid())::text then
    return false;
  end if;
  v_assignment := v_parts[1]::uuid;

  return exists (
    select 1
    from public.course_assignments a
    join public.enrollments e
      on e.course_id = a.course_id and e.student_id = (select auth.uid())
    where a.id = v_assignment and a.is_published
  ) and not exists (
    select 1 from public.course_assignment_submissions s
    where s.assignment_id = v_assignment
      and s.student_id = (select auth.uid())
      and s.graded_at is not null
  );
end;
$$;

-- Can the signed-in user read this file? (its owner, or the lecturer)
create or replace function public.course_can_read_submission_file(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_parts text[] := string_to_array(p_name, '/');
begin
  if array_length(v_parts, 1) <> 3 or v_parts[1] !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  return v_parts[2] = (select auth.uid())::text
    or public.course_is_manager(public.course_assignment_course(v_parts[1]::uuid));
end;
$$;

revoke execute on function public.course_can_upload_submission_file(text) from public, anon;
revoke execute on function public.course_can_read_submission_file(text) from public, anon;
grant execute on function public.course_can_upload_submission_file(text) to authenticated;
grant execute on function public.course_can_read_submission_file(text) to authenticated;

drop policy if exists "course_assignment_files_insert" on storage.objects;
create policy "course_assignment_files_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'course-assignment-files'
    and public.course_can_upload_submission_file(name)
  );

drop policy if exists "course_assignment_files_select" on storage.objects;
create policy "course_assignment_files_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'course-assignment-files'
    and public.course_can_read_submission_file(name)
  );

-- Students may remove their own old uploads until the work is graded.
drop policy if exists "course_assignment_files_delete" on storage.objects;
create policy "course_assignment_files_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'course-assignment-files'
    and public.course_can_upload_submission_file(name)
  );

-- =========================================================
-- 3. CERTIFICATES
-- =========================================================
-- Names are copied in when issued, so a certificate still reads the same
-- if the course is later renamed or deleted.
create table if not exists public.course_certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid references public.courses (id) on delete set null,
  student_name text not null,
  course_title text not null,
  lecturer_name text,
  issued_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create index if not exists idx_course_certificates_student
  on public.course_certificates (student_id);

alter table public.course_certificates enable row level security;

drop policy if exists "course_certificates_select" on public.course_certificates;
create policy "course_certificates_select"
  on public.course_certificates for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_admin()
    or (course_id is not null and public.course_is_manager(course_id))
  );

grant select on public.course_certificates to authenticated;

-- Issue a certificate if the student has finished every lesson. Internal.
create or replace function public.course_issue_certificate(p_student uuid, p_course uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_done integer;
  v_code text;
  v_course_title text;
  v_lecturer_name text;
  v_student_name text;
begin
  if exists (
    select 1 from public.course_certificates
    where student_id = p_student and course_id = p_course
  ) then
    return;
  end if;

  select count(*) into v_total
  from public.lessons l
  join public.modules m on m.id = l.module_id
  where m.course_id = p_course;

  select count(*) into v_done
  from public.lesson_progress lp
  join public.lessons l on l.id = lp.lesson_id
  join public.modules m on m.id = l.module_id
  where lp.student_id = p_student and m.course_id = p_course;

  if v_total = 0 or v_done < v_total then
    return;
  end if;

  select c.title, nullif(btrim(p.full_name), '')
  into v_course_title, v_lecturer_name
  from public.courses c
  left join public.profiles p on p.id = c.lecturer_id
  where c.id = p_course;

  select coalesce(nullif(btrim(full_name), ''), 'USTED student')
  into v_student_name
  from public.profiles where id = p_student;

  loop
    v_code := 'USTED-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5)) || '-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));
    exit when not exists (select 1 from public.course_certificates where code = v_code);
  end loop;

  insert into public.course_certificates
    (code, student_id, course_id, student_name, course_title, lecturer_name)
  values
    (v_code, p_student, p_course, v_student_name, v_course_title, v_lecturer_name)
  on conflict (student_id, course_id) do nothing;

  if found then
    perform public.course_notify(
      p_student, 'certificate',
      'You earned a certificate 🎓',
      'You finished ' || v_course_title || '. Download or share it.',
      '/certificates/' || v_code,
      p_course
    );
  end if;
end;
$$;

revoke execute on function public.course_issue_certificate(uuid, uuid) from public, anon, authenticated;

create or replace function public.course_certificate_on_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course uuid;
begin
  select m.course_id into v_course
  from public.lessons l
  join public.modules m on m.id = l.module_id
  where l.id = new.lesson_id;

  if v_course is not null then
    perform public.course_issue_certificate(new.student_id, v_course);
  end if;
  return new;
end;
$$;

revoke execute on function public.course_certificate_on_progress() from public, anon, authenticated;

drop trigger if exists course_certificate_on_progress on public.lesson_progress;
create trigger course_certificate_on_progress
  after insert on public.lesson_progress
  for each row execute function public.course_certificate_on_progress();

-- Anyone with the code (even logged out) can check a certificate.
create or replace function public.verify_course_certificate(p_code text)
returns table (
  code text,
  student_name text,
  course_title text,
  lecturer_name text,
  issued_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.code, c.student_name, c.course_title, c.lecturer_name, c.issued_at
  from public.course_certificates c
  where c.code = upper(btrim(p_code));
$$;

revoke execute on function public.verify_course_certificate(text) from public;
grant execute on function public.verify_course_certificate(text) to anon, authenticated;

-- Certificates for everyone who has already finished a course.
do $$
declare
  r record;
begin
  for r in select student_id, course_id from public.enrollments loop
    perform public.course_issue_certificate(r.student_id, r.course_id);
  end loop;
end;
$$;

-- =========================================================
-- 4. Live updates for the notification bell
-- =========================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'course_notifications'
  ) then
    alter publication supabase_realtime add table public.course_notifications;
  end if;
end;
$$;

notify pgrst, 'reload schema';
