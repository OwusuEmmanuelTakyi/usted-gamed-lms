# Setup and deployment

## Requirements

- Node.js 20 or later, and npm
- A Supabase project (this app's project is shared with another app, see [Database](database.md#the-shared-project))
- Optional: a Google Gemini API key for the AI tutor and AI quiz drafts

## 1. Install

```bash
npm install
```

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill it in. `.env.local` is gitignored; never commit real keys.

| Variable | Needed for | Where to find it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Everything | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Everything | Same page, the `anon` / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Logging in with a student ID, signing up (ID check), admin **Add account** | Same page, the `service_role` key. **Server only**: it's read only in files marked `server-only` |
| `NEXT_PUBLIC_SITE_URL` | Email confirmation and password-reset links, certificate share links | Your site's address, e.g. `https://learn.example.edu.gh`. Use `http://localhost:3000` locally |
| `GEMINI_API_KEY` | AI tutor, AI quiz drafts | Google AI Studio |
| `GEMINI_MODEL` | AI tutor, AI quiz drafts | A Gemini model name, e.g. `gemini-2.5-flash` |

Without the service role key, students can still log in with email, but student-ID login, signup and **Add account** show an "unavailable" message. Without the Gemini variables the AI features say "AI is not set up yet" and everything else works.

On Vercel, `VERCEL_PROJECT_PRODUCTION_URL` is used as a fallback for the site address if `NEXT_PUBLIC_SITE_URL` isn't set.

## 3. Database

The schema lives in [`supabase/migrations/`](../supabase/migrations), one SQL file per change, applied in filename order. The project's database is not reachable from the Supabase CLI link used in development, so migrations have been applied by pasting each file into the **Supabase SQL Editor** and running it. The later files are written to be safe to run twice.

For a brand-new Supabase project, run every file in order. For the existing project, run only the files that haven't been applied yet; [Database → Migration history](database.md#migration-history) lists them.

After running SQL that adds functions, refresh the API's cache if a page reports that a function isn't in the schema cache:

```sql
notify pgrst, 'reload schema';
```

### Auth settings (Supabase dashboard → Authentication)
- **URL configuration**: set the Site URL to `NEXT_PUBLIC_SITE_URL`, and add `<site>/auth/callback` to the redirect URLs. Signup confirmation and password reset both return through `/auth/callback`.
- Email confirmation is expected to be on.

### Storage
The assignments migration creates a private bucket, `course-assignment-files` (10 MB limit, document, image and zip types only). Nothing else needs setting up.

### Realtime
Chat and the notification bell use Supabase Realtime. The migrations add `course_messages` and `course_notifications` to the `supabase_realtime` publication.

## 4. Create the first admin

New accounts are always students. To make the first admin, sign up normally, then run this in the SQL Editor (the role guard lets changes through when there is no logged-in user, which is the case in the SQL Editor):

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'person@example.com');
```

After that, admins can promote others from **Admin → Users**, or create lecturer and admin accounts from **Add account**.

## 5. Run

```bash
npm run dev     # development, http://localhost:3000
npm run build   # production build, also type-checks
npm run start   # serve the production build
npm run lint    # ESLint
```

`next dev` rewrites the Next.js section of `AGENTS.md`. Commit that change with your work to keep the tree clean.

## 6. Deploy

The app is a standard Next.js project and deploys to Vercel without extra config:

1. Import the GitHub repository in Vercel.
2. Add the environment variables from step 2 (Production, and Preview if you use it). Set `NEXT_PUBLIC_SITE_URL` to the production address.
3. Deploy. Pushes to `main` deploy to production.
4. In Supabase Auth URL configuration, add the production `/auth/callback` URL.

**Order matters:** when a change includes a new migration, run the migration in Supabase **before** (or right as) the code reaches production. Pages that depend on new tables will error until it's applied.

## 7. Checks before pushing

There is no automated test suite yet. Before pushing, run:

```bash
npx tsc --noEmit -p .
npm run lint
npm run build
```

If TypeScript complains about route types after adding a page or layout, run `npx next typegen`.
