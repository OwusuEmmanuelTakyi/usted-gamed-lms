-- =========================================================
-- Migration 1: Core schema
-- =========================================================

-- 1. Roles a user can have
create type public.user_role as enum ('student', 'lecturer', 'admin');

-- 2. A function that keeps "updated_at" fresh on every edit
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Profiles: one row per user, linked to Supabase's login table
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role public.user_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Courses
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  lecturer_id uuid not null references public.profiles (id) on delete restrict,
  title text not null,
  description text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Modules (sections of a course)
create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Lessons
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  title text not null,
  content text,
  video_url text,
  file_path text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Enrollments: which student joined which course
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- 8. Lesson progress: which lessons a student has completed
create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

-- 9. Indexes to keep lookups fast
create index idx_courses_lecturer on public.courses (lecturer_id);
create index idx_modules_course on public.modules (course_id);
create index idx_lessons_module on public.lessons (module_id);
create index idx_enrollments_student on public.enrollments (student_id);
create index idx_enrollments_course on public.enrollments (course_id);
create index idx_progress_student on public.lesson_progress (student_id);
create index idx_progress_lesson on public.lesson_progress (lesson_id);

-- 10. Auto-update "updated_at" on edits
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.courses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.modules
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();

-- 11. Turn on Row Level Security (RLS) for every table.
-- With RLS on and no policies yet, nobody can read or write through the API.
-- That is the safe default. We add the rules in Stage 9.
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;