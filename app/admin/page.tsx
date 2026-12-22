import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/src/components/ui/icons";
import {
  Avatar,
  buttonStyles,
  Card,
  CardHeader,
  formatDate,
  PageHeader,
  PageSkeleton,
  RoleBadge,
  StatCard,
  type UserRole,
} from "@/src/components/ui/ui";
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

type RecentUser = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  created_at: string;
};

const overviewKeys: (keyof AdminOverview)[] = [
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

function isAdminOverview(value: unknown): value is AdminOverview {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const overview = value as Record<string, unknown>;
  return overviewKeys.every(
    (key) =>
      typeof overview[key] === "number" && Number.isFinite(overview[key]),
  );
}

function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

function MetricRow({
  icon,
  label,
  value,
}: {
  icon: IconName;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="flex items-center gap-3 text-sm text-stone-700">
        <Icon name={icon} className="h-4 w-4 text-stone-400" />
        {label}
      </dt>
      <dd className="text-sm font-bold tabular-nums text-usted-charcoal">
        {value.toLocaleString()}
      </dd>
    </div>
  );
}

const quickActions: {
  href: string;
  title: string;
  description: string;
  icon: IconName;
}[] = [
  {
    href: "/admin/users/new?role=lecturer",
    title: "Add a lecturer",
    description: "Create a login for teaching staff",
    icon: "userPlus",
  },
  {
    href: "/admin/users?role=student",
    title: "Enrol a student",
    description: "Pick a student, then choose a course",
    icon: "graduation",
  },
  {
    href: "/admin/courses?status=draft",
    title: "Review drafts",
    description: "Publish courses that are ready",
    icon: "book",
  },
];

async function AdminOverviewContent() {
  const admin = await requireRole(["admin"]);

  const supabase = await createClient();
  const [overviewResult, recentResult] = await Promise.all([
    supabase.rpc("get_admin_overview"),
    supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  if (overviewResult.error) {
    throw new Error(
      `Could not load the admin overview: ${overviewResult.error.message}`,
    );
  }
  if (!isAdminOverview(overviewResult.data)) {
    throw new Error("The admin overview came back in an unexpected shape.");
  }
  if (recentResult.error) {
    throw new Error("Could not load the newest accounts. Please try again.");
  }

  const data = overviewResult.data;
  const recentUsers = (recentResult.data ?? []) as RecentUser[];
  const firstName = admin.fullName.trim().split(/\s+/)[0] || "there";
  const activeShare = percent(data.active_this_week, data.students);
  const totalCourses = data.courses_published + data.courses_draft;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description="Here is how people are learning across USTED LearnAI right now."
        actions={
          <>
            <a
              href="/admin/export/students"
              download
              className={buttonStyles.secondary}
            >
              <Icon name="download" className="h-4 w-4" />
              Export CSV
            </a>
            <Link href="/admin/users/new" className={buttonStyles.primary}>
              <Icon name="userPlus" className="h-4 w-4" />
              Add account
            </Link>
          </>
        }
      />

      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="sr-only">
          Key numbers
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Students"
            value={data.students}
            icon="graduation"
            hint={`${data.enrollments.toLocaleString()} course enrolments`}
          />
          <StatCard
            label="Teaching staff"
            value={data.lecturers}
            icon="book"
            tone="gold"
            hint={`${data.admins} ${data.admins === 1 ? "admin" : "admins"} manage the platform`}
          />
          <StatCard
            label="Published courses"
            value={data.courses_published}
            icon="sparkles"
            tone="green"
            hint={
              data.courses_draft > 0
                ? `${data.courses_draft} more in draft`
                : "No drafts waiting"
            }
          />
          <StatCard
            label="Active this week"
            value={data.active_this_week}
            icon="activity"
            tone="stone"
            hint={`${activeShare}% of students earned XP this week`}
          />
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" aria-labelledby="learning-heading">
          <CardHeader
            id="learning-heading"
            title="Learning activity"
            description="All-time totals unless marked otherwise"
          />
          <div className="grid gap-x-8 px-5 pb-2 sm:grid-cols-2 sm:px-6">
            <dl className="divide-y divide-stone-100">
              <MetricRow icon="check" label="Lessons completed" value={data.lessons_completed} />
              <MetricRow icon="sparkles" label="XP earned this week" value={data.xp_this_week} />
              <MetricRow icon="activity" label="Quiz attempts" value={data.quiz_attempts} />
            </dl>
            <dl className="divide-y divide-stone-100">
              <MetricRow icon="users" label="Enrolments" value={data.enrollments} />
              <MetricRow icon="book" label="Lessons" value={data.lessons} />
              <MetricRow icon="overview" label="Courses (all)" value={totalCourses} />
            </dl>
          </div>
          <div className="border-t border-stone-100 px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-stone-700">
                Courses published
              </span>
              <span className="font-bold tabular-nums text-usted-charcoal">
                {percent(data.courses_published, totalCourses)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Share of courses published"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent(data.courses_published, totalCourses)}
              className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"
            >
              <div
                className="h-full rounded-full bg-usted-burgundy"
                style={{
                  width: `${percent(data.courses_published, totalCourses)}%`,
                }}
              />
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2" aria-labelledby="recent-heading">
          <CardHeader
            id="recent-heading"
            title="Newest accounts"
            action={
              <Link href="/admin/users" className={`${buttonStyles.ghost} -my-2`}>
                View all
              </Link>
            }
          />
          {recentUsers.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-stone-600">
              No one has joined yet.
            </p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentUsers.map((user) => {
                const name = user.full_name?.trim() || "Unnamed user";
                return (
                  <li key={user.id}>
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="flex items-center gap-3 px-5 py-3 motion-safe:transition-colors hover:bg-usted-cream/70 focus-visible:bg-usted-cream focus-visible:outline-none sm:px-6"
                    >
                      <Avatar name={name} seed={user.id} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-usted-charcoal">
                          {name}
                        </span>
                        <span className="block truncate text-xs text-stone-500">
                          {user.email ?? "No email"} · {formatDate(user.created_at)}
                        </span>
                      </span>
                      <RoleBadge role={user.role} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2" aria-labelledby="ai-heading">
          <CardHeader
            id="ai-heading"
            title="AI usage"
            description="Limits: 15 tutor questions per student and 10 quiz generations per lecturer, each day."
          />
          <dl className="divide-y divide-stone-100 px-5 pb-2 sm:px-6">
            <MetricRow icon="sparkles" label="Tutor questions today" value={data.ai_tutor_today} />
            <MetricRow icon="book" label="Quiz generations today" value={data.ai_quizgen_today} />
            <MetricRow icon="activity" label="AI requests in total" value={data.ai_total} />
          </dl>
        </Card>

        <section aria-labelledby="actions-heading" className="lg:col-span-3">
          <h2
            id="actions-heading"
            className="mb-3 text-base font-bold text-usted-charcoal"
          >
            Quick actions
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {quickActions.map((action) => (
              <li key={action.href}>
                <Link
                  href={action.href}
                  className="group flex h-full flex-col rounded-2xl border border-stone-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(48,45,49,0.04)] motion-safe:transition hover:-translate-y-0.5 hover:border-usted-burgundy/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-usted-burgundy/10 text-usted-burgundy">
                    <Icon name={action.icon} />
                  </span>
                  <span className="mt-3 flex items-center gap-1 font-semibold text-usted-charcoal">
                    {action.title}
                    <Icon
                      name="chevronRight"
                      className="h-4 w-4 text-stone-400 motion-safe:transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                  <span className="mt-0.5 text-sm text-stone-600">
                    {action.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading the admin overview" />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
