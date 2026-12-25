# Architecture

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Server Components, Server Actions, Turbopack) |
| UI | React 19, Tailwind CSS 4 |
| Database and auth | Supabase: Postgres with Row Level Security, Supabase Auth, Realtime, Storage |
| AI | Google Gemini over its REST API (`src/lib/gemini.ts`) |
| Hosting | Vercel (expected) |

There is no separate backend. Pages are Server Components that query Supabase directly with the signed-in user's session, and forms call Server Actions. **The database enforces who may see and change what** (Row Level Security and `security definer` functions), so a bug in a page can't leak another user's data.

> This Next.js version differs from older ones. Read the guides in `node_modules/next/dist/docs/` before changing framework-level code (see `AGENTS.md`).

## Folder layout

```
app/                         Routes (App Router)
  page.tsx                   Public landing page
  login/ signup/ forgot-password/ reset-password/ auth/   Authentication
  dashboard/                 Student home
  courses/                   Catalogue, course page, lessons, assignments
    actions.ts               enrol, complete lesson
    quiz-actions.ts          submit a quiz
    tutor-actions.ts         AI tutor
    assignment-actions.ts    hand in an assignment
  messages/                  Student chat
  notifications/             Student notifications
  leaderboard/  profile/     Ranks, account
  lecturer/                  Teaching studio (layout = sidebar)
    actions.ts               courses, modules, lessons
    quiz-actions.ts ai-quiz-actions.ts   quizzes, AI drafts
    assignment-actions.ts    assignments and grading
    courses/[courseId]/      editor, students, assignments
    messages/ notifications/
  admin/                     Admin area (layout = sidebar)
    actions.ts               roles, enrolments, accounts, courses
    export/students/route.ts CSV export
  certificates/[code]/       Public certificate page
  verify/                    Public certificate check
src/
  components/
    ui/                      Shared design system (buttons, cards, icons, sidebar, bell, badges)
    chat/                    Chat workspace and thread
    notifications/           Notification feed and list
    StudentNav.tsx           Student bottom navigation
  lib/
    auth.ts                  getCurrentUserWithRole(), requireRole()
    supabase/                server.ts, client.ts, admin.ts (service role)
    gamification.ts          levels, streaks, badges, leaderboard
    chat.ts                  chat types, Ghana-time formatting, requestTimestamp()
    assignments.ts           assignment types, due-date helpers, file rules
    student-id.ts            student-ID rules and lookups
    gemini.ts                Gemini client with friendly errors
    video.ts                 safe YouTube URL parsing
    site-url.ts              public site address
supabase/migrations/         Database schema, one file per change
proxy.ts                     Session refresh and login redirects
```

## Request flow

1. **`proxy.ts`** runs on every request (Next.js 16's name for middleware). It refreshes the Supabase session cookie and sends logged-out visitors to `/login`, except on public paths (`/`, login, signup, forgot password, `/auth/callback`, `/verify`, `/certificates/*`). Logged-in users opening login or signup go to `/dashboard`.
2. **The page** calls `requireRole([...])` from `src/lib/auth.ts`. It reads the user and their `profiles.role`, sends logged-out users to `/login` and the wrong role to `/dashboard`.
3. **Data** is read with `createClient()` from `src/lib/supabase/server.ts`, which uses the request's cookies, so every query runs as that user under Row Level Security.
4. **Changes** go through Server Actions (`"use server"` files). Each action checks the role again, validates input, calls Supabase (a table write or an RPC), then `revalidatePath()`s the affected pages. Actions return `{ error }` or `{ success }` for `useActionState` forms.

### Rendering rules in this project
`next.config.ts` turns on `cacheComponents` and `partialPrefetching`. That means:
- Anything that depends on the request (cookies, the user, the current time) must sit inside a `<Suspense>` boundary, and must come after `await io()` (from `next/cache`). `requireRole()` and `getCurrentUserWithRole()` already call `io()`.
- Use `requestTimestamp()` from `src/lib/chat.ts` instead of `Date.now()` in Server Components. Calling `Date.now()` during render fails the build ("used `Date.now()` before accessing uncached data") and the `react-hooks/purity` lint rule.
- Client components that use `usePathname()` need a Suspense boundary on routes with dynamic segments. `UnreadBadge` and `NotificationBell` include their own.
- `page.tsx` files may only export the page and route config. Put extra components in a separate file.

## Authentication

- Supabase Auth with email and password. A database trigger (`handle_new_user`) creates a `profiles` row with role `student` for every new user; another (`sync_profile_from_auth`) copies the email and the student ID from the signup form.
- **Student-ID login**: if the login field has no `@`, `app/auth/actions.ts` looks up the email for that ID with the server-only function `email_for_student_id`, called with the service role key, then signs in with email and password. The error message is the same whether the ID or the password is wrong.
- **Roles** live in `profiles.role` (`student`, `lecturer`, `admin`). Only admins can change roles (enforced by a trigger), except from the Supabase dashboard.
- `src/lib/supabase/admin.ts` creates a service-role client for the few admin tasks that need it (creating accounts with `auth.admin.createUser`, student-ID lookups). It imports `server-only`, so it can't end up in browser code.

## Realtime

- **Chat** (`src/components/chat/ChatThread.tsx`) subscribes to inserts and updates on `course_messages` for one conversation. Sending is optimistic: the message shows at once with a temporary ID and is confirmed or offered for retry.
- **Unread badges** (`UnreadBadge`) and the **notification bell** (`NotificationBell`) subscribe to `course_messages` / `course_notifications` and re-count through an RPC. Realtime respects Row Level Security, so each user only hears about their own rows.

## Notifications

Notifications are written only by the database, inside triggers and functions, via the internal `course_notify()` function:

| Event | Who is notified | Created by |
| --- | --- | --- |
| New chat message | The other person in the conversation | trigger on `course_messages` |
| Assignment published | Every enrolled student | trigger on `course_assignments` |
| Work handed in | The course's lecturer | `submit_course_assignment()` |
| Work graded | The student | `grade_course_submission()` |
| Certificate issued | The student | `course_issue_certificate()` |

An unread notification for the same thing is updated rather than duplicated. Reading a conversation marks its message notification as read.

## Assignment files

Students upload straight from the browser to the private Storage bucket `course-assignment-files`, at `<assignment id>/<student id>/<random>-<file name>`. Then the Server Action records the path with `submit_course_assignment()`, which checks the path belongs to that student and assignment. Storage policies only allow uploads by enrolled students before grading, and downloads by the file's owner or the course's lecturer. Lecturers get one-hour signed download links.

## AI features

`src/lib/gemini.ts` calls the Gemini REST API with `GEMINI_API_KEY` and `GEMINI_MODEL` and turns failures into one of a few reasons (not configured, rate limited, blocked, truncated, bad response, unavailable) with friendly messages.

- **AI tutor** (`app/courses/tutor-actions.ts`): answers a student's question using only that lesson's title and content.
- **AI quiz drafts** (`app/lecturer/ai-quiz-actions.ts`): asks for structured JSON questions from a lesson; the lecturer reviews them before saving.

Before every AI request the action calls `use_ai_quota()`, which records the use and refuses past the daily limit: 15 tutor questions and 10 quiz drafts per user per day, counted in Ghana time. The limits are set in that database function.

## Certificates

A trigger on `lesson_progress` calls `course_issue_certificate()` after each completed lesson. When every lesson in the course is done, it stores a certificate with a random code (`USTED-XXXXX-XXXXX`) and copies of the student's name, course title and lecturer's name, so renaming or deleting a course doesn't change issued certificates. `verify_course_certificate()` is the only function anonymous visitors can call; it returns one certificate by exact code. The certificate page prints as one landscape A4 page via `@page` CSS.

## Design system

`src/components/ui/` holds the shared pieces used across admin, lecturer and the newer student screens: `buttonStyles`, `inputStyles`, `PageHeader`, `Card`, `CardHeader`, `StatCard`, `StatusPill`, `RoleBadge`, `Avatar`, `EmptyState`, `FormMessage`, `PageSkeleton`, the `Icon` set, `ConsoleShell`/`ConsoleSidebar` (the admin and lecturer layout), `SearchField`, `CopyButton`, `UnreadBadge` and `NotificationBell`.

Brand colours (Tailwind theme in `app/globals.css`): `usted-burgundy`, `usted-burgundy-deep`, `usted-gold`, `usted-cream`, `usted-charcoal`.

The screens follow the same usability rules throughout: visible loading states, confirmation before destructive or high-impact actions, clear empty states with a next step, labelled form fields with limits shown, 44px minimum touch targets, keyboard focus outlines, a skip link, and reduced motion respected (`motion-safe:`).

## Times and dates

Everything is shown in **Africa/Accra** time, which is GMT all year. The server and browser format dates the same way to avoid hydration mismatches. Assignment deadlines entered in a `datetime-local` field are read as GMT for the same reason.
