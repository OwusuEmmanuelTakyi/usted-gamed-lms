# Troubleshooting

Problems seen while building the project, and their fixes.

## "Could not find the function public.… in the schema cache"
The page calls a database function that doesn't exist yet, or the API hasn't noticed it.
1. Check the migration that creates it has been run (see [Database → Migration history](database.md#migration-history)).
2. Run `notify pgrst, 'reload schema';` in the SQL Editor and reload the page.

## `column "student_id" does not exist` when running a migration
The migration used a generic table name (such as `conversations`) that already belongs to the other app in the shared project, so `create table if not exists` skipped it and later statements failed. Use `course_`-prefixed names. See [the shared project](database.md#the-shared-project).

## Admin pages say "Not allowed", or `/admin` shows 404 for a real admin
The live `is_admin()` once returned false for admins. Check it from the SQL Editor:
```sql
select id, role from public.profiles where role = 'admin';
```
If the role is right but admin pages still fail, run `20261222095900_restore_is_admin.sql`. If the overview still fails, re-create `get_admin_overview()` and `get_admin_courses()` from `20261209105300_add_admin_tools.sql` (drop them first).

## Build error: "used `Date.now()` before accessing uncached data" (or `new Date()`)
With `cacheComponents` on, a Server Component read the clock before any request data. Put `await io()` (from `next/cache`) first in that component, then use `requestTimestamp()` from `src/lib/chat.ts`. See [Architecture → Rendering rules](architecture.md#rendering-rules-in-this-project).

## Build error about `usePathname` / missing Suspense boundary
A client component using `usePathname()` rendered outside `<Suspense>` on a route with a dynamic segment. Wrap it in `<Suspense>` (as `UnreadBadge` and `NotificationBell` do).

## TypeScript: `LayoutProps<"/…">` or route types not found
Route types are generated. Run `npx next typegen`.

## "Sign up is unavailable" / student-ID login doesn't work / "Add account" fails
`SUPABASE_SERVICE_ROLE_KEY` is missing or wrong in the environment. Add it (server-only) and restart or redeploy.

## "AI is not set up yet"
`GEMINI_API_KEY` or `GEMINI_MODEL` is missing. "The AI is busy" means Gemini is rate-limiting; the daily per-user limits are a separate message.

## Confirmation or reset emails link to localhost
`NEXT_PUBLIC_SITE_URL` isn't set to the real address in production, or the Supabase Auth URL configuration doesn't include `<site>/auth/callback`.

## A file upload fails on an assignment
- Over 10 MB, or not an accepted type (PDF, Word, PowerPoint, Excel, text, PNG/JPEG, zip): the form says so before uploading.
- The work is already graded, the student isn't enrolled, or the assignment is unpublished: storage refuses the upload.
- The `course-assignment-files` bucket is missing: run the assignments migration.

## Messages or the bell don't update live
The table must be in the `supabase_realtime` publication. Check:
```sql
select tablename from pg_publication_tables where pubname = 'supabase_realtime';
```
`course_messages` and `course_notifications` should be listed. The migrations add them.

## Line-ending warnings from Git
Many files use Windows (CRLF) line endings. Git's "LF will be replaced by CRLF" warnings are harmless.
