import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AdminNav from "@/src/components/AdminNav";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type AdminOverview = {
  students: number;
  lecturers: number;
  admins: number;
  courses_published: number;
  courses_draft: number;
  lessons: number;
  enrollments: number;
  lessons_completed: number;
  active_this_week: number;
  xp_this_week: number;
  quiz_attempts: number;
  ai_tutor_today: number;
  ai_quizgen_today: number;
  ai_total: number;
};

type Metric = {
  label: string;
  value: number;
};

function isAdminOverview(value: unknown): value is AdminOverview {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const overview = value as Record<string, unknown>;
  const keys: (keyof AdminOverview)[] = [
    "students",
    "lecturers",
    "admins",
    "courses_published",
    "courses_draft",
    "lessons",
    "enrollments",
    "lessons_completed",
    "active_this_week",
    "xp_this_week",
    "quiz_attempts",
    "ai_tutor_today",
    "ai_quizgen_today",
    "ai_total",
  ];

  return keys.every(
    (key) =>
      typeof overview[key] === "number" && Number.isFinite(overview[key]),
  );
}

function MetricGroup({
  title,
  metrics,
}: {
  title: string;
  metrics: Metric[];
}) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-usted-burgundy">
        {title}
      </h2>
      <dl className="grid grid-cols-2 gap-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="min-w-0 rounded-2xl border border-usted-burgundy/10 bg-white p-4 shadow-sm sm:p-5"
          >
            <dt className="mt-1 text-sm leading-5 text-gray-600">
              {metric.label}
            </dt>
            <dd className="mt-2 text-2xl font-bold tabular-nums text-usted-charcoal sm:text-3xl">
              {metric.value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

async function AdminOverviewContent() {
  await requireRole(["admin"]);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_admin_overview");

  if (error || !isAdminOverview(data)) {
    notFound();
  }

  const people: Metric[] = [
    { label: "Students", value: data.students },
    { label: "Lecturers", value: data.lecturers },
    { label: "Admins", value: data.admins },
  ];
  const learning: Metric[] = [
    { label: "Published courses", value: data.courses_published },
    { label: "Draft courses", value: data.courses_draft },
    { label: "Lessons", value: data.lessons },
    { label: "Enrolments", value: data.enrollments },
  ];
  const activity: Metric[] = [
    { label: "Lessons completed", value: data.lessons_completed },
    { label: "Active students this week", value: data.active_this_week },
    { label: "XP earned this week", value: data.xp_this_week },
    { label: "Quiz attempts", value: data.quiz_attempts },
  ];
  const ai: Metric[] = [
    { label: "Tutor questions today", value: data.ai_tutor_today },
    { label: "Quiz generations today", value: data.ai_quizgen_today },
    { label: "AI requests in total", value: data.ai_total },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <AdminNav active="overview" />

      <header>
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
          Admin workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
          Admin overview
        </h1>
        <p className="mt-2 text-gray-600">
          A snapshot of people, learning activity, and AI usage.
        </p>
      </header>

      <div className="space-y-6">
        <MetricGroup title="People" metrics={people} />
        <MetricGroup title="Learning" metrics={learning} />
        <MetricGroup title="Activity" metrics={activity} />
        <div className="space-y-3">
          <MetricGroup title="AI" metrics={ai} />
          <p className="text-sm leading-6 text-gray-600">
            Daily limits: 15 tutor questions per student and 10 quiz
            generations per lecturer.
          </p>
        </div>
      </div>

      <section
        aria-label="Quick links"
        className="grid gap-3 sm:grid-cols-2"
      >
        <Link
          href="/admin/users"
          className="inline-flex min-h-14 items-center justify-between rounded-xl bg-usted-burgundy px-5 py-4 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
        >
          Manage users <span aria-hidden="true">→</span>
        </Link>
        <Link
          href="/admin/courses"
          className="inline-flex min-h-14 items-center justify-between rounded-xl border border-usted-burgundy/20 bg-white px-5 py-4 font-bold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
        >
          Manage courses <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <p className="mx-auto max-w-5xl rounded-2xl bg-white p-6 text-gray-600 shadow-sm">
            Loading admin overview...
          </p>
        }
      >
        <AdminOverviewContent />
      </Suspense>
    </main>
  );
}
