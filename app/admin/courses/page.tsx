import Link from "next/link";
import { Suspense } from "react";
import AdminNav from "@/src/components/AdminNav";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import PublishButton from "./publish-button";
import ReassignForm from "./reassign-form";

type AdminCoursesPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

type AdminCourse = {
  course_id: string;
  title: string;
  is_published: boolean;
  created_at: string;
  lecturer_id: string;
  lecturer_name: string;
  lecturer_email: string | null;
  student_count: number;
  lesson_count: number;
};

type LecturerOption = {
  id: string;
  full_name: string | null;
  email: string | null;
};

async function AdminCoursesContent({
  searchParams,
}: AdminCoursesPageProps) {
  const admin = await requireRole(["admin"]);
  void admin;
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  const supabase = await createClient();
  const [
    { data: courseData, error: coursesError },
    { data: lecturerData, error: lecturersError },
  ] = await Promise.all([
    supabase.rpc("get_admin_courses"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("role", ["lecturer", "admin"])
      .order("full_name", { ascending: true }),
  ]);

  if (coursesError) {
    throw new Error("Could not load courses. Please try again.");
  }
  if (lecturersError) {
    throw new Error("Could not load lecturers. Please try again.");
  }

  const courses = (courseData ?? []) as AdminCourse[];
  const lecturers = (lecturerData ?? []) as LecturerOption[];
  const filteredCourses = query
    ? courses.filter(
        (course) =>
          course.title.toLowerCase().includes(query) ||
          course.lecturer_name.toLowerCase().includes(query),
      )
    : courses;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AdminNav active="courses" />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
            Admin workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
            All courses
          </h1>
          <p className="mt-2 text-gray-600">
            Publish courses and keep their lecturer assignments up to date.
          </p>
        </div>
        <p className="rounded-full bg-white px-4 py-2 text-sm font-bold text-usted-burgundy shadow-sm">
          {filteredCourses.length}{" "}
          {filteredCourses.length === 1 ? "course" : "courses"}
        </p>
      </header>

      <form
        method="get"
        action="/admin/courses"
        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <label
          htmlFor="course-search"
          className="mb-2 block text-sm font-semibold text-usted-charcoal"
        >
          Search by course or lecturer
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="course-search"
            name="q"
            type="search"
            defaultValue={typeof q === "string" ? q : ""}
            placeholder="Type a course or lecturer name"
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <button
            type="submit"
            className="min-h-12 rounded-xl bg-usted-burgundy px-5 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Search
          </button>
          {query && (
            <Link
              href="/admin/courses"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      {filteredCourses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-usted-burgundy/25 bg-white p-6 text-center text-gray-700">
          {query
            ? "No courses match that search. Try another course or lecturer name."
            : "No courses have been created yet."}
        </p>
      ) : (
        <ul className="space-y-4">
          {filteredCourses.map((course) => (
            <li
              key={course.course_id}
              className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words text-xl font-bold text-usted-charcoal">
                    {course.title}
                  </h2>
                  <p className="mt-1 break-words text-sm text-gray-600">
                    Lecturer: {course.lecturer_name}
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-700">
                    {course.student_count} students · {course.lesson_count} lessons
                  </p>
                </div>
                <span
                  className={`inline-flex min-h-8 shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold ${
                    course.is_published
                      ? "bg-green-50 text-green-800"
                      : "bg-usted-cream text-usted-charcoal"
                  }`}
                >
                  {course.is_published ? "Published" : "Draft"}
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Link
                  href={`/lecturer/courses/${course.course_id}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-usted-burgundy/20 bg-white px-4 py-2 text-sm font-bold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                >
                  Open editor
                </Link>
                <Link
                  href={`/lecturer/courses/${course.course_id}/students`}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-usted-burgundy/20 bg-white px-4 py-2 text-sm font-bold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                >
                  Students
                </Link>
                <PublishButton
                  courseId={course.course_id}
                  isPublished={course.is_published}
                />
              </div>

              <ReassignForm
                courseId={course.course_id}
                currentLecturerId={course.lecturer_id}
                lecturers={lecturers}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminCoursesPage({
  searchParams,
}: AdminCoursesPageProps) {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <p className="mx-auto max-w-5xl rounded-2xl bg-white p-6 text-gray-600 shadow-sm">
            Loading courses...
          </p>
        }
      >
        <AdminCoursesContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
