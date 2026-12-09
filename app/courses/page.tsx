import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import StudentNav from "@/src/components/StudentNav";
import { createClient } from "@/src/lib/supabase/server";

async function CourseCatalog() {
  const user = await requireRole(["student"]);
  const supabase = await createClient();
  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, title, description, created_at")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (coursesError) {
    throw new Error("Could not load courses. Please try again.");
  }

  if (courses.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-600">
        No published courses are available right now. Please check back soon.
      </p>
    );
  }

  const courseIds = courses.map((course) => course.id);
  const [{ data: modules, error: modulesError }, { data: enrollments, error: enrollmentsError }] =
    await Promise.all([
      supabase.from("modules").select("id, course_id").in("course_id", courseIds),
      supabase
        .from("enrollments")
        .select("course_id")
        .eq("student_id", user.userId)
        .in("course_id", courseIds),
    ]);

  if (modulesError || enrollmentsError) {
    throw new Error("Could not load course details. Please try again.");
  }

  const courseByModule = new Map<string, string>();
  for (const courseModule of modules) {
    courseByModule.set(courseModule.id, courseModule.course_id);
  }

  let lessons: { module_id: string }[] = [];
  if (modules.length > 0) {
    const { data: lessonRows, error: lessonsError } = await supabase
      .from("lessons")
      .select("module_id")
      .in(
        "module_id",
        modules.map((module) => module.id),
      );

    if (lessonsError) {
      throw new Error("Could not load course lesson counts. Please try again.");
    }

    lessons = lessonRows;
  }

  const lessonCounts = new Map<string, number>();
  for (const lesson of lessons) {
    const courseId = courseByModule.get(lesson.module_id);
    if (courseId) {
      lessonCounts.set(courseId, (lessonCounts.get(courseId) ?? 0) + 1);
    }
  }

  const enrolledCourseIds = new Set(
    enrollments.map((enrollment) => enrollment.course_id),
  );

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <li key={course.id}>
          <Link
            href={`/courses/${course.id}`}
            className="flex min-h-full flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm motion-safe:transition hover:border-usted-burgundy/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-gray-900">
                {course.title}
              </h2>
              {enrolledCourseIds.has(course.id) && (
                <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                  Enrolled
                </span>
              )}
            </div>
            <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
              {course.description || "No description yet."}
            </p>
            <p className="mt-auto pt-5 text-sm font-medium text-gray-700">
              {lessonCounts.get(course.id) ?? 0} lessons
            </p>
            <span className="sr-only">View {course.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function CoursesPage() {
  return (
    <>
      <main className="min-h-screen bg-usted-cream px-4 py-10 pb-28 sm:py-14 sm:pb-28">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Course catalog</h1>
            <p className="mt-2 text-gray-600">
              Find a course and start learning at your own pace.
            </p>
          </header>
          <Suspense
            fallback={
              <p className="rounded-xl bg-white p-6 text-gray-600">
                Loading courses...
              </p>
            }
          >
            <CourseCatalog />
          </Suspense>
        </div>
      </main>
      <StudentNav active="courses" />
    </>
  );
}
