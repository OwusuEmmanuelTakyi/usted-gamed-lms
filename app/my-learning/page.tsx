import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

function EmptyLearningState() {
  return (
    <section className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
      <h2 className="text-xl font-semibold text-gray-900">
        You are not enrolled in any courses yet
      </h2>
      <p className="mt-2 text-gray-600">
        Browse the catalog to find a course to get started.
      </p>
      <Link
        href="/courses"
        className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
      >
        Browse courses
      </Link>
    </section>
  );
}

async function LearningCourses() {
  const user = await requireRole(["student"]);
  const supabase = await createClient();
  const { data: enrollments, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("student_id", user.userId)
    .order("enrolled_at", { ascending: false });

  if (enrollmentError) {
    throw new Error("Could not load your courses. Please try again.");
  }

  if (enrollments.length === 0) {
    return <EmptyLearningState />;
  }

  const courseIds = enrollments.map((enrollment) => enrollment.course_id);
  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("id, title")
    .in("id", courseIds);

  if (coursesError) {
    throw new Error("Could not load your courses. Please try again.");
  }
  if (courses.length === 0) {
    return <EmptyLearningState />;
  }

  const visibleCourseIds = courses.map((course) => course.id);
  const { data: modules, error: modulesError } = await supabase
    .from("modules")
    .select("id, course_id, lessons(id)")
    .in("course_id", visibleCourseIds);

  if (modulesError) {
    throw new Error("Could not load your course lessons. Please try again.");
  }

  const lessonCourseIds = new Map<string, string>();
  const totalByCourse = new Map<string, number>();

  for (const course of courses) {
    totalByCourse.set(course.id, 0);
  }

  for (const courseModule of modules) {
    for (const lesson of courseModule.lessons) {
      lessonCourseIds.set(lesson.id, courseModule.course_id);
      totalByCourse.set(
        courseModule.course_id,
        (totalByCourse.get(courseModule.course_id) ?? 0) + 1,
      );
    }
  }

  const lessonIds = [...lessonCourseIds.keys()];
  let completedByCourse = new Map<string, number>();

  if (lessonIds.length > 0) {
    const { data: completedLessons, error: progressError } = await supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("student_id", user.userId)
      .in("lesson_id", lessonIds);

    if (progressError) {
      throw new Error("Could not load your lesson progress. Please try again.");
    }

    completedByCourse = new Map<string, number>();
    for (const completedLesson of completedLessons) {
      const courseId = lessonCourseIds.get(completedLesson.lesson_id);
      if (courseId) {
        completedByCourse.set(
          courseId,
          (completedByCourse.get(courseId) ?? 0) + 1,
        );
      }
    }
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {courses.map((course) => {
        const total = totalByCourse.get(course.id) ?? 0;
        const completed = completedByCourse.get(course.id) ?? 0;
        const percentage =
          total === 0 ? 0 : Math.round((completed / total) * 100);
        const buttonText =
          completed === 0 ? "Start" : completed === total ? "Review" : "Continue";

        return (
          <li
            key={course.id}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              {course.title}
            </h2>
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm text-gray-700">
                <span>
                  {completed} of {total} lessons done
                </span>
                <span>{percentage}%</span>
              </div>
              <div
                role="progressbar"
                aria-label={`${course.title} progress`}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={completed}
                className="h-3 overflow-hidden rounded-full bg-gray-200"
              >
                <div
                  className="h-full rounded-full bg-green-600 transition-all"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
            <Link
              href={`/courses/${course.id}`}
              className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
            >
              {buttonText}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function MyLearningPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-8 text-3xl font-bold text-gray-900">My learning</h1>
        <Suspense
          fallback={
            <p className="rounded-xl bg-white p-6 text-gray-600">
              Loading your courses...
            </p>
          }
        >
          <LearningCourses />
        </Suspense>
      </div>
    </main>
  );
}
