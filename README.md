# USTED LearnAI

A gamified learning platform for the Akenten Appiah-Menka University of Skills Training and Entrepreneurial Development (USTED). Lecturers build courses with lessons, quizzes and assignments. Students learn at their own pace, earn XP, levels, streaks and badges, ask an AI tutor about each lesson, message their lecturers and earn certificates. Admins manage accounts, enrolments and courses.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4 and Supabase (Postgres, Auth, Realtime, Storage), with Google Gemini for the AI features.

## Documentation

| Guide | What it covers |
| --- | --- |
| [User guide](docs/user-guide.md) | What students, lecturers and admins can do, screen by screen |
| [Setup and deployment](docs/setup-and-deployment.md) | Running it locally, environment variables, the database, deploying |
| [Architecture](docs/architecture.md) | How the code is organised, how pages load data, auth, realtime, AI |
| [Database](docs/database.md) | Every table, function and access rule, and the migration history |
| [Troubleshooting](docs/troubleshooting.md) | Errors seen so far and how to fix them |

## Quick start

You need Node.js 20 or later and access to the project's Supabase project.

```bash
npm install
cp .env.example .env.local   # or create it by hand, see the setup guide
npm run dev
```

Open http://localhost:3000. The [setup guide](docs/setup-and-deployment.md) lists every environment variable and the database steps.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Builds for production (also type-checks) |
| `npm run start` | Serves the production build |
| `npm run lint` | Runs ESLint |

## Important: the database is shared

The Supabase project also hosts a second, unrelated app that has its own `conversations`, `messages`, `notifications` and other tables. Every LMS object added since December 2026 is prefixed `course_` to avoid clashes. Never change or drop tables you don't recognise. See [Database](docs/database.md#the-shared-project).
