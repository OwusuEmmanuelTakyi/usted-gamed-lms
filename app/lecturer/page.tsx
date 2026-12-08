import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/auth/actions";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

async function CourseDashboard() {
  const currentUser = await requireRole(["lecturer", "admin"]);
  const supabase = await createClient();

  let coursesQuery = supabase
    .from("courses")
    .select("id, title, is_published, created_at");

  if (currentUser.role !== "admin") {
    coursesQuery = coursesQuery.eq("lecturer_id", currentUser.userId);
  }

  const { data: courses, error } = await coursesQuery.order("created_at", {
    ascending: false,
  });

  if (error) {
    throw new Error("Could not load courses. Please try again.");
  }

  const publishedCount = courses.filter((course) => course.is_published).length;
  const draftCount = courses.length - publishedCount;
  const isAdmin = currentUser.role === "admin";
  const firstName = currentUser.fullName.trim().split(/\s+/)[0] || "there";
  const metrics = [
    { label: "Total courses", value: courses.length, icon: "📚" },
    { label: "Published", value: publishedCount, icon: "🌟" },
    { label: "Drafts", value: draftCount, icon: "📝" },
  ];

  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-6 text-white shadow-lg sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-gold">
          {isAdmin ? "Admin · course management" : "Lecturer workspace"}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {isAdmin ? "Course control center" : `Welcome back, ${firstName}`}
        </h1>
        <p className="mt-3 max-w-2xl text-white/90">
          {isAdmin
            ? "Review and manage courses across the USTED learning platform."
            : "Build clear learning journeys and help your students make progress."}
        </p>
      </section>

      <section aria-label="Course totals">
        <ul className="grid gap-3 sm:grid-cols-3">
          {metrics.map((metric) => (
            <li
              key={metric.label}
              className="rounded-2xl border border-usted-burgundy/10 bg-white p-5 shadow-sm"
            >
              <span className="text-2xl" aria-hidden="true">
                {metric.icon}
              </span>
              <p className="mt-4 text-3xl font-bold tabular-nums text-usted-burgundy">
                {metric.value}
              </p>
              <h2 className="mt-1 text-sm font-medium text-gray-700">
                {metric.label}
              </h2>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="courses-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="courses-heading"
              className="text-2xl font-bold text-usted-charcoal"
            >
              {isAdmin ? "All courses" : "Your courses"}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Open a course to update its lessons and quizzes.
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-usted-burgundy shadow-sm">
            {courses.length} {courses.length === 1 ? "course" : "courses"}
          </span>
        </div>

        {courses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-usted-burgundy/25 bg-white px-5 py-10 text-center shadow-sm">
            <span className="text-4xl" aria-hidden="true">
              📚
            </span>
            <h3 className="mt-3 text-lg font-bold text-usted-charcoal">
              No courses yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-gray-600">
              Start with one course. You can add modules, lessons, and quizzes
              as you build it.
            </p>
            <Link
              href="/lecturer/courses/new"
              className="mt-5 inline-flex min-h-12 items-center justify-center rounded-xl bg-usted-burgundy px-5 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              Create your first course
            </Link>
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {courses.map((course) => (
              <li key={course.id}>
                <article className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm motion-safe:transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xl"
                        aria-hidden="true"
                      >
                        📘
                      </span>
                      <h3 className="pt-1 text-lg font-bold text-usted-charcoal">
                        {course.title}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        course.is_published
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {course.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-gray-600">
                    {course.is_published
                      ? "Visible in the course catalog."
                      : "Only visible to the teaching team until published."}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <Link
                      href={`/lecturer/courses/${course.id}`}
                      className="inline-flex min-h-11 items-center justify-between rounded-xl border border-usted-burgundy/20 px-4 py-2 font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                    >
                      Manage course <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href={`/lecturer/courses/${course.id}/students`}
                      className="min-h-11 py-3 text-sm font-semibold text-usted-burgundy underline decoration-usted-burgundy/40 underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                    >
                      Students
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function LecturerPage() {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-5 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-4 shadow-sm sm:p-5">
          <Link
            href="/dashboard"
            aria-label="USTED Learning Hub dashboard"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-burgundy"
          >
            <Image
              src="/usted-logo.png"
              alt="USTED Learning Hub"
              width={170}
              height={67}
              className="h-11 w-auto"
            />
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/lecturer/courses/new"
              className="inline-flex min-h-12 items-center rounded-xl bg-usted-burgundy px-4 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              + New course
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="min-h-12 rounded-xl border border-gray-300 px-4 py-3 font-semibold text-gray-700 motion-safe:transition-colors hover:border-usted-burgundy/40 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
              >
                Log out
              </button>
            </form>
          </div>
        </header>

        <Suspense
          fallback={
            <p className="rounded-2xl bg-white p-6 text-gray-600 shadow-sm">
              Loading your teaching dashboard...
            </p>
          }
        >
          <div className="space-y-6">
            <CourseDashboard />
          </div>
        </Suspense>
      </div>
    </main>
  );
}
