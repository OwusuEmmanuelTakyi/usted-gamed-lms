# Database

Supabase Postgres. The full schema is in [`supabase/migrations/`](../supabase/migrations).

- [The shared project](#the-shared-project)
- [Security model](#security-model)
- [Tables](#tables)
- [Functions](#functions)
- [Triggers](#triggers)
- [Storage](#storage)
- [Migration history](#migration-history)
- [Writing a new migration](#writing-a-new-migration)

## The shared project

The Supabase project also hosts a **second, unrelated app** (a lost-and-found service). Its tables live in the same `public` schema: `items`, `claims`, `claim_events`, `claim_private`, `item_private`, `matches`, `notifications`, `push_subscriptions`, `admins`, `admin_log`, `contact_messages`, `conversations`, `messages` and `conversation_participants`, plus functions such as `notify_user` and `take_undelivered_notifications`, and the Storage bucket `item-photos`.

Rules:
- **Never alter, drop or write to that app's objects.**
- Name every new LMS table, function, trigger, policy and bucket with a `course_` prefix (or another name you've checked is free). An early chat migration used `create table if not exists public.conversations`, silently reused the other app's table, and failed. That's why chat is `course_conversations` / `course_messages`.
- To see what exists, read the API's OpenAPI listing, which shows every exposed table, column and function:
  `GET <SUPABASE_URL>/rest/v1/` with the service role key as `apikey` and `Authorization: Bearer`.

## Security model

- **Row Level Security is on for every LMS table.** Policies decide which rows each signed-in user can see or change.
- **Default privileges are revoked.** Each table grants only what the app needs to the `authenticated` role (for example, `select` only on tables written by functions). Logged-out visitors (`anon`) get nothing except `verify_course_certificate()`.
- **Writes with rules go through functions.** Paying XP, submitting quizzes and assignments, grading, starting chats and marking things read all run in `security definer` functions that check permissions first. They all set `search_path = ''` and use fully qualified names.
- **Internal helpers** (such as `award_badge`, `course_notify`, `course_add_xp`, `course_issue_certificate`) have execute revoked from everyone, so only other functions and triggers can use them.
- **Quiz answers are hidden from students**: correct answers sit in `quiz_answer_keys`, readable only by the course's lecturer and admins. Scoring happens in `submit_quiz()`.
- The **service role key** bypasses RLS but has no table grants in this project. The app uses it only for `auth.admin.createUser` and the two student-ID functions.

Shared permission helpers:

| Function | True when the signed-in user… |
| --- | --- |
| `is_admin()` | has role `admin` |
| `current_user_role()` | (returns their role) |
| `can_manage_lesson(lesson)` | lectures that lesson's course, or is an admin |
| `is_enrolled_for_lesson(lesson)` | is enrolled in that lesson's course |
| `course_is_manager(course)` | lectures the course, or is an admin |
| `course_is_student(course)` | is enrolled in the course |
| `is_course_conversation_member(conversation)` | is the student in it or the course's lecturer |

## Tables

### Users and courses
| Table | Purpose | Who can read | Who can write |
| --- | --- | --- | --- |
| `profiles` | One row per user: `full_name`, `role`, `email`, `student_id` (unique, upper case) | Self; admins | Self (name only); admins. Role, email and student ID are guarded by triggers |
| `courses` | `title`, `description`, `lecturer_id`, `is_published` | Published: everyone signed in. Drafts: owner, admins | Lecturers (own courses), admins |
| `modules` | Sections of a course, ordered by `position` | Same as the course | Course owner, admins |
| `lessons` | `title`, `content`, `video_url`, `file_path` (not used yet), `position` | Same as the course | Course owner, admins |
| `enrollments` | Student ↔ course, `enrolled_at` | The student, the course's lecturer, admins | Students enrol themselves in published courses; admins enrol students in published courses; students and admins can remove |
| `lesson_progress` | Completed lessons | The student, the lecturer, admins | Only `complete_lesson()` |

### Gamification
| Table | Purpose |
| --- | --- |
| `student_stats` | `total_xp`, `level`, `current_streak`, `longest_streak`, `last_active_date` |
| `xp_events` | Every XP award. Unique on (student, action, ref), so each reward is paid once |
| `badges` | The 9 badge definitions (code, name, description, emoji) |
| `user_badges` | Badges earned |

All read-only for the app; written by `complete_lesson()`, `submit_quiz()` and `course_add_xp()`.

### Quizzes and AI
| Table | Purpose |
| --- | --- |
| `quiz_questions` | Up to 10 per lesson: `prompt`, `options` (array), `position` |
| `quiz_answer_keys` | `correct_index` per question (lecturers and admins only) |
| `quiz_attempts` | Each attempt's `score` and `total` |
| `ai_usage` | One row per AI request, for the daily limits |

### Chat
| Table | Purpose |
| --- | --- |
| `course_conversations` | One per (course, student). The other side is whoever lectures the course now. `last_message_at` keeps the inbox sorted |
| `course_messages` | `body` (1–2000 characters), `sender_id`, `read_at`. Members can read and insert as themselves |

### Notifications, assignments, certificates
| Table | Purpose |
| --- | --- |
| `course_notifications` | `kind` (`message`, `assignment_new`, `assignment_submitted`, `assignment_graded`, `certificate`), `title`, `body`, `link`, `ref_id`, `read_at`. Each user reads only their own |
| `course_assignments` | `title`, `instructions`, `due_at`, `max_points` (1–1000), `allow_late`, `is_published`. Managed by the course's lecturer; enrolled students see published ones |
| `course_assignment_submissions` | One per (assignment, student): `body`, `file_path`, `file_name`, `file_size`, `submitted_at`, `grade`, `feedback`, `graded_at`, `graded_by`. The student and the lecturer can read; written only by functions |
| `course_certificates` | `code`, `student_id`, `course_id` (kept as null if the course is deleted), copies of `student_name`, `course_title`, `lecturer_name`, `issued_at`. One per (student, course) |

## Functions

Functions the app calls (all require a signed-in user unless noted):

| Function | Called from | What it does |
| --- | --- | --- |
| `complete_lesson(lesson)` | Lesson page | Records progress, pays XP, updates streak and level, awards badges, returns what changed |
| `submit_quiz(lesson, answers)` | Lesson quiz | Scores against the hidden keys, records the attempt, pays pass/perfect XP once, awards badges |
| `add_quiz_question(lesson, prompt, options, correct)` | Course editor | Adds a question and its answer key (max 10 per lesson) |
| `get_leaderboard(period, limit)` | Ranks | Weekly or all-time XP ranking, first name + last initial, always includes you |
| `use_ai_quota(feature)` | AI actions | Counts and records AI use; 15 tutor / 10 quiz drafts a day |
| `get_course_students(course)` | Lecturer students, assignments | Roster with name, student ID, email, progress, last active, quiz average, XP. Lecturer or admin only |
| `get_admin_overview()`, `get_admin_courses()` | Admin | Totals and course list. Admins only |
| `email_for_student_id(id)`, `student_id_taken(id)` | Login, signup, Add account | **Service role only** |
| `start_course_conversation(course, student?)` | "Message" buttons | Gets or creates the conversation. Students pass only the course; lecturers pass the student too |
| `get_my_course_conversations(conversation?)` | Inboxes | Your conversations with names, last message and unread count |
| `mark_course_conversation_read(conversation)` | Chat thread | Marks the other person's messages read |
| `get_course_unread_count()` | Unread badge | Unread chat messages for you |
| `get_course_notification_count()` | Bell | Your unread notifications |
| `mark_course_notifications_read(ids?)` | Notifications | Marks the given ones, or all, read |
| `submit_course_assignment(assignment, body, file_path?, file_name?, file_size?)` | Assignment page | Checks enrolment, deadline, file path and grading status; saves or replaces; pays +15 XP if on time; notifies the lecturer; returns the replaced file path so it can be deleted |
| `grade_course_submission(submission, grade, feedback)` | Lecturer assignment page | Course manager only; grade between 0 and the maximum; notifies the student |
| `verify_course_certificate(code)` | Certificate page | **Also available logged out.** Returns one certificate by exact code |

Internal (not callable from the app): `award_badge`, `course_add_xp`, `course_notify`, `course_issue_certificate`, `course_assignment_course`, `course_can_upload_submission_file`, `course_can_read_submission_file`, and the trigger functions below.

## Triggers

| Trigger | On | Does |
| --- | --- | --- |
| `on_auth_user_created` | `auth.users` insert | Creates the profile (role `student`) |
| `on_auth_user_sync_profile` | `auth.users` insert/update | Copies email, and the student ID from signup |
| `prevent_role_change` | `profiles` update | Only admins (or the dashboard) can change roles |
| `guard_profile_identity` | `profiles` update | Only admins, the sync trigger or the dashboard can change email or student ID |
| `check_course_lecturer` | `courses` insert/update | A course must belong to a lecturer or admin |
| `set_updated_at` | several tables | Keeps `updated_at` current |
| `course_touch_conversation` | `course_messages` insert | Updates the conversation's `last_message_at` |
| `course_notify_new_message` | `course_messages` insert | Notifies the other person |
| `course_clear_message_notification` | `course_messages` read | Clears that conversation's message notification |
| `course_notify_assignment_published` | `course_assignments` insert / publish | Notifies enrolled students |
| `course_certificate_on_progress` | `lesson_progress` insert | Issues a certificate when the course is finished |

## Storage

| Bucket | Access | Path |
| --- | --- | --- |
| `course-assignment-files` (private, 10 MB, documents/images/zip) | Upload and delete: the student, while enrolled and before grading. Read: the student and the course's lecturer | `<assignment id>/<student id>/<random>-<file name>` |

## Migration history

All of these have been applied to the live project (as of 25 December 2026).

| File | Adds |
| --- | --- |
| `20261208092031_create_core_schema` | Roles, profiles, courses, modules, lessons, enrolments, lesson progress |
| `20261208092913_add_rls_policies` | Row Level Security policies, `is_admin()`, the role guard |
| `20261208093456_add_new_user_trigger` | Profile created on signup |
| `20261208095350_grant_table_privileges` | Explicit table grants |
| `20261208103006_add_gamification_engine` | XP, levels, streaks, badges, leaderboard, `complete_lesson()` |
| `20261208112919_add_quizzes` | Quizzes with hidden answer keys, `submit_quiz()`, quiz badges |
| `20261208142544_add_lecturer_stats` | First `get_course_students()` |
| `20261209093632_add_ai_usage` | AI usage log and daily limits |
| `20261209105300_add_admin_tools` | Admin overview and course list, course-owner check |
| `20261222095900_restore_is_admin` | Fixes `is_admin()`, which had stopped recognising admins on the live database |
| `20261222100000_admin_enrollments` | Admins may enrol students in published courses |
| `20261222120000_student_ids_and_emails` | `profiles.email` and `profiles.student_id`, student-ID login functions, identity guard |
| `20261222140000_course_chat_and_roster` | Chat tables and functions, roster with names, IDs and emails |
| `20261225100000_notifications_assignments_certificates` | Notifications, assignments with file uploads, certificates |

The live database has drifted from the files in places (some objects existed before their migration, and `get_admin_overview`/`get_admin_courses` were re-created by hand once). Don't assume a migration ran just because the file exists: check the OpenAPI listing above.

## Writing a new migration

1. Create `supabase/migrations/<YYYYMMDDHHMMSS>_<what_it_does>.sql`.
2. Use `course_`-prefixed names and check they're free.
3. Make it safe to re-run: `create table if not exists`, `create or replace function`, `drop policy if exists` before `create policy`, `drop trigger if exists` before `create trigger`.
4. For every table: `enable row level security`, policies, then explicit `grant`s to `authenticated` only for what the app needs.
5. For every function: `set search_path = ''`, qualify names with `public.`, `revoke execute … from public, anon`, then grant to `authenticated` (or to no one for internal helpers).
6. End with `notify pgrst, 'reload schema';`.
7. Run it in the Supabase SQL Editor before deploying the code that needs it.
