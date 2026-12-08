import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type StudentsPageProps = {
  params: Promise<{ courseId: string }>;
};

type CourseStudent = {
  student_id: string;
  full_name: string;
  enrolled_at: string;
  lessons_done: number;
  total_lessons: number;
  last_active: string | null;
  avg_quiz_percent: number | null;
  total_xp: number;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function getCurrentTimestamp(): number {
  return Date.now();
}

function daysSince(timestamp: string | null, now: number): number | null {
  if (!timestamp) {
    return null;
  }

  const activeAt = Date.parse(timestamp);
  if (!Number.isFinite(activeAt)) {
    return null;
  }

  return Math.max(0, Math.floor((now - activeAt) / DAY_IN_MS));
}

function lastActiveLabel(timestamp: string | null, now: number): string {
  const days = daysSince(timestamp, now);

  if (days === null) {
    return "Never";
  }
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }

  return `${days} days ago`;
}

async function StudentsContent({ params }: StudentsPageProps) {
  const { courseId } = await params;
  await requireRole(["lecturer", "admin"]);
  const supabase = await createClient();

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("title")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Could not load this course. Please try again.");
  }
  if (!course) {
    notFound();
  }

  const { data, error: studentsError } = await supabase.rpc(
    "get_course_students",
    { p_course_id: courseId },
  );

  if (studentsError) {
    notFound();
  }

  const students = (data ?? []) as CourseStudent[];

  // Use one timestamp so every activity label is consistent on this page.
  const now = getCurrentTimestamp();
  const weekAgo = now - 7 * DAY_IN_MS;
  const studentsWithLessons = students.filter(
    (student) => student.total_lessons > 0,
  );
  const averageCompletion =
    studentsWithLessons.length === 0
      ? 0
      : Math.round(
          (studentsWithLessons.reduce(
            (total, student) =>
              total + student.lessons_done / student.total_lessons,
            0,
          ) /
            studentsWithLessons.length) *
            100,
        );
  const quizScores = students
    .map((student) => student.avg_quiz_percent)
    .filter((score): score is number => score !== null);
  const averageQuizScore =
    quizScores.length === 0
      ? null
      : Math.round(
          quizScores.reduce((total, score) => total + score, 0) /
            quizScores.length,
        );
  const activeThisWeek = students.filter((student) => {
    if (!student.last_active) {
      return false;
    }

    const activeAt = Date.parse(student.last_active);
    return Number.isFinite(activeAt) && activeAt >= weekAgo;
  }).length;
  const needsNudge = students.filter((student) => {
    if (!student.last_active) {
      return true;
    }

    const activeAt = Date.parse(student.last_active);
    return !Number.isFinite(activeAt) || activeAt < weekAgo;
  });
  const summaryCards = [
    { label: "Enrolled", value: students.length },
    { label: "Avg completion", value: `${averageCompletion}%` },
    { label: "Active this week", value: activeThisWeek },
    {
      label: "Avg quiz score",
      value: averageQuizScore === null ? "–" : `${averageQuizScore}%`,
    },
  ];

  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-3xl bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-5 text-white shadow-lg sm:p-8">
          <Link
            href={`/lecturer/courses/${courseId}`}
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-white/90 underline decoration-white/50 underline-offset-4 motion-safe:transition-colors hover:text-usted-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            ← Back to course
          </Link>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-usted-gold">
            Course insights
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Students: {course.title}
          </h1>
          <p className="mt-2 text-sm text-white/85">
            A quick view of class progress and recent activity.
          </p>
        </header>

        <section aria-label="Course student summary">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {summaryCards.map((card) => (
              <li
                key={card.label}
                className="rounded-2xl border border-usted-burgundy/10 bg-white p-4 shadow-sm sm:p-5"
              >
                <p className="text-sm font-medium text-gray-600">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-usted-burgundy sm:text-3xl">
                  {card.value}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {needsNudge.length > 0 && (
          <section
            aria-labelledby="needs-nudge-heading"
            className="rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl" aria-hidden="true">
                👋
              </span>
              <div>
                <h2
                  id="needs-nudge-heading"
                  className="text-xl font-bold text-usted-burgundy-deep"
                >
                  Needs a nudge 👋
                </h2>
                <p className="mt-1 text-sm text-gray-700">
                  These students may appreciate a quick check-in.
                </p>
              </div>
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {needsNudge.map((student) => (
                <li
                  key={student.student_id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-4 py-3"
                >
                  <span className="font-semibold text-usted-charcoal">
                    {student.full_name}
                  </span>
                  <span className="shrink-0 text-right text-sm text-gray-600">
                    {student.last_active
                      ? `Last active ${daysSince(student.last_active, now) ?? 0} days ago`
                      : "Has not started yet"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="all-students-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="all-students-heading"
                className="text-2xl font-bold text-usted-charcoal"
              >
                All students
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Individual progress and activity for this course.
              </p>
            </div>
            {students.length > 0 && (
              <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-usted-burgundy shadow-sm">
                {students.length}{" "}
                {students.length === 1 ? "student" : "students"}
              </span>
            )}
          </div>

          {students.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-usted-burgundy/25 bg-white px-5 py-10 text-center shadow-sm">
              <span className="text-4xl" aria-hidden="true">
                📚
              </span>
              <p className="mt-3 font-semibold text-usted-charcoal">
                No students yet. Share the course with your class so they can
                enrol! 📚
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {students.map((student) => {
                const progressPercent =
                  student.total_lessons === 0
                    ? 0
                    : Math.round(
                        (Math.min(
                          student.lessons_done,
                          student.total_lessons,
                        ) /
                          student.total_lessons) *
                          100,
                      );

                return (
                  <li
                    key={student.student_id}
                    className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="text-lg font-bold text-usted-charcoal">
                        {student.full_name}
                      </h3>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-usted-burgundy">
                        {student.total_xp} XP
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between gap-3 text-sm text-gray-700">
                        <span>
                          {student.lessons_done} of {student.total_lessons}{" "}
                          lessons
                        </span>
                        <span className="font-semibold">
                          {progressPercent}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${student.full_name} lesson progress`}
                        aria-valuemin={0}
                        aria-valuemax={student.total_lessons || 1}
                        aria-valuenow={Math.min(
                          student.lessons_done,
                          student.total_lessons,
                        )}
                        className="h-2.5 overflow-hidden rounded-full bg-usted-burgundy/10"
                      >
                        <div
                          className="h-full rounded-full bg-usted-burgundy"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <dl className="mt-4 grid gap-3 border-t border-gray-100 pt-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-gray-500">Last active</dt>
                        <dd className="mt-0.5 font-medium text-gray-800">
                          {lastActiveLabel(student.last_active, now)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Quiz average</dt>
                        <dd className="mt-0.5 font-medium text-gray-800">
                          {student.avg_quiz_percent === null
                            ? "No quizzes yet"
                            : `${student.avg_quiz_percent}%`}
                        </dd>
                      </div>
                    </dl>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

export default function StudentsPage({ params }: StudentsPageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
          <p className="mx-auto max-w-5xl rounded-2xl bg-white p-5 text-gray-600 shadow-sm">
            Loading course students...
          </p>
        </main>
      }
    >
      <StudentsContent params={params} />
    </Suspense>
  );
}
