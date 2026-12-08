import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

async function CourseList() {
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

  if (courses.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600">
        No courses yet. Create your first course to get started.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {courses.map((course) => (
        <li
          key={course.id}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-gray-900">
              {course.title}
            </h2>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                course.is_published
                  ? "bg-green-100 text-green-800"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {course.is_published ? "Published" : "Draft"}
            </span>
          </div>
          <Link
            href={`/lecturer/courses/${course.id}`}
            className="mt-4 inline-flex font-medium text-blue-700 underline"
          >
            Manage course
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function LecturerPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold text-gray-900">My courses</h1>
          <Link
            href="/lecturer/courses/new"
            className="rounded-md bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
          >
            New course
          </Link>
        </header>

        <Suspense
          fallback={
            <p className="rounded-lg bg-white p-6 text-gray-600">
              Loading courses...
            </p>
          }
        >
          <CourseList />
        </Suspense>
      </div>
    </main>
  );
}
