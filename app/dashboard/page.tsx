import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/auth/actions";
import StudentNav from "@/src/components/StudentNav";
import {
  doneToday,
  displayedStreak,
  getAllBadgesWithStatus,
  getMyStats,
  levelProgress,
  levelTitle,
} from "@/src/lib/gamification";
import { createClient } from "@/src/lib/supabase/server";

type StudentHomeProps = {
  userId: string;
  fullName: string;
};

async function StudentHome({ userId, fullName }: StudentHomeProps) {
  const supabase = await createClient();
  const [
    { data: enrollments, error: enrollmentError },
    stats,
    badges,
  ] = await Promise.all([
    supabase
      .from("enrollments")
      .select("course_id, enrolled_at")
      .eq("student_id", userId)
      .order("enrolled_at", { ascending: false }),
    getMyStats(userId),
    getAllBadgesWithStatus(userId),
  ]);

  if (enrollmentError) {
    throw new Error("Could not load your courses. Please try again.");
  }

  const enrolledCourseIds = [
    ...new Set(enrollments.map((enrollment) => enrollment.course_id)),
  ];
  let courses: Array<{ id: string; title: string }> = [];
  let modules: Array<{ id: string; course_id: string; position: number }> = [];
  let lessons: Array<{
    id: string;
    module_id: string;
    title: string;
    position: number;
  }> = [];
  let progressRows: Array<{ lesson_id: string }> = [];

  if (enrolledCourseIds.length > 0) {
    const { data, error } = await supabase
      .from("courses")
      .select("id, title")
      .in("id", enrolledCourseIds);

    if (error) {
      throw new Error("Could not load your courses. Please try again.");
    }
    courses = data;
  }

  const visibleCourseIds = courses.map((course) => course.id);
  if (visibleCourseIds.length > 0) {
    const { data, error } = await supabase
      .from("modules")
      .select("id, course_id, position")
      .in("course_id", visibleCourseIds)
      .order("position", { ascending: true });

    if (error) {
      throw new Error("Could not load your course outline. Please try again.");
    }
    modules = data;
  }

  const moduleIds = modules.map((courseModule) => courseModule.id);
  if (moduleIds.length > 0) {
    const { data, error } = await supabase
      .from("lessons")
      .select("id, module_id, title, position")
      .in("module_id", moduleIds)
      .order("position", { ascending: true });

    if (error) {
      throw new Error("Could not load your lessons. Please try again.");
    }
    lessons = data;
  }

  const lessonIds = lessons.map((lesson) => lesson.id);
  if (lessonIds.length > 0) {
    const { data, error } = await supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("student_id", userId)
      .in("lesson_id", lessonIds);

    if (error) {
      throw new Error("Could not load your lesson progress. Please try again.");
    }
    progressRows = data;
  }

  const courseById = new Map(courses.map((course) => [course.id, course]));
  const modulesByCourse = new Map<string, typeof modules>();
  for (const courseModule of modules) {
    const courseModules = modulesByCourse.get(courseModule.course_id) ?? [];
    courseModules.push(courseModule);
    modulesByCourse.set(courseModule.course_id, courseModules);
  }

  const lessonsByModule = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const moduleLessons = lessonsByModule.get(lesson.module_id) ?? [];
    moduleLessons.push(lesson);
    lessonsByModule.set(lesson.module_id, moduleLessons);
  }

  const completedLessonIds = new Set(
    progressRows.map((progress) => progress.lesson_id),
  );
  const courseProgress = enrollments.flatMap((enrollment) => {
    const course = courseById.get(enrollment.course_id);
    if (!course) {
      return [];
    }

    const courseModules = modulesByCourse.get(course.id) ?? [];
    const courseLessons = courseModules.flatMap((courseModule) =>
      (lessonsByModule.get(courseModule.id) ?? [])
        .slice()
        .sort((first, second) => first.position - second.position),
    );
    const completed = courseLessons.filter((lesson) =>
      completedLessonIds.has(lesson.id),
    ).length;

    return [
      {
        id: course.id,
        title: course.title,
        total: courseLessons.length,
        completed,
        percent:
          courseLessons.length === 0
            ? 0
            : Math.round((completed / courseLessons.length) * 100),
        nextLesson:
          courseLessons.find(
            (lesson) => !completedLessonIds.has(lesson.id),
          ) ?? null,
      },
    ];
  });

  // Calculate the daily streak only after all request-time data has loaded.
  const streak = displayedStreak(stats);
  const isDoneToday = doneToday(stats);
  const level = levelProgress(stats.total_xp);
  const firstName = fullName.trim().split(/\s+/)[0] || "there";
  const courseToContinue = courseProgress.find(
    (course) => course.completed < course.total && course.nextLesson !== null,
  );
  const continueLabel = courseToContinue
    ? "Continue learning"
    : enrollments.length === 0
      ? "Pick your first course"
      : "Find a new course";

  return (
    <>
      <main className="min-h-screen bg-gray-50 px-4 pb-28 pt-6 sm:pt-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <header>
            <h1 className="text-3xl font-bold text-gray-900">
              Hi {firstName} 👋
            </h1>
            <p className="mt-2 text-gray-600">
              Keep learning, growing, and collecting badges.
            </p>
          </header>

          <section
            aria-label="Your level and XP"
            className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-3xl font-extrabold text-indigo-800">
                {level.level}
              </span>
              <div>
                <p className="text-sm font-medium text-indigo-700">
                  Level {level.level}
                </p>
                <h2 className="text-xl font-bold text-gray-900">
                  {levelTitle(level.level)}
                </h2>
              </div>
            </div>
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm text-gray-700">
                <span>{stats.total_xp} total XP</span>
                <span>{level.percent}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="XP progress to next level"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={level.percent}
                className="h-3 overflow-hidden rounded-full bg-indigo-100"
              >
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${level.percent}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-gray-600">
                {level.xpToNext} XP to level {level.level + 1}
              </p>
            </div>
          </section>

          <section
            aria-label="Your streak"
            className="rounded-2xl border border-orange-100 bg-orange-50 p-5 sm:p-6"
          >
            <h2 className="text-xl font-bold text-orange-950">
              🔥 {streak}-day streak
            </h2>
            <p className="mt-2 text-orange-900">
              {isDoneToday
                ? "Done for today ✅"
                : streak > 0
                  ? "Complete a lesson today to keep your streak!"
                  : "Complete a lesson to start your streak"}
            </p>
          </section>

          <section
            aria-label="Continue your learning"
            className="rounded-2xl bg-blue-900 p-5 text-white shadow-sm sm:p-6"
          >
            <Link
              href={
                courseToContinue
                  ? `/courses/${courseToContinue.id}/lessons/${courseToContinue.nextLesson?.id}`
                  : "/courses"
              }
              className="flex min-h-14 items-center justify-center rounded-xl bg-white px-5 py-4 text-center text-lg font-bold text-blue-900 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {continueLabel}
            </Link>
            {courseToContinue?.nextLesson ? (
              <p className="mt-3 text-center text-sm text-blue-100">
                Up next: {courseToContinue.nextLesson.title} ·{" "}
                {courseToContinue.title}
              </p>
            ) : (
              <p className="mt-3 text-center text-sm text-blue-100">
                {enrollments.length === 0
                  ? "Choose a course and start earning XP."
                  : "You finished every course. Keep exploring!"}
              </p>
            )}
          </section>

          <section aria-labelledby="my-courses-heading">
            <h2
              id="my-courses-heading"
              className="mb-3 text-xl font-bold text-gray-900"
            >
              My courses
            </h2>
            {courseProgress.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-300 bg-white p-5 text-gray-600">
                Your enrolled courses will appear here.
              </p>
            ) : (
              <ul className="space-y-3">
                {courseProgress.map((course) => (
                  <li key={course.id}>
                    <Link
                      href={`/courses/${course.id}`}
                      className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold text-gray-900">
                          {course.title}
                        </h3>
                        <span className="shrink-0 text-sm text-gray-600">
                          {course.percent}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${course.title} progress`}
                        aria-valuemin={0}
                        aria-valuemax={course.total}
                        aria-valuenow={course.completed}
                        className="mt-3 h-2.5 overflow-hidden rounded-full bg-gray-200"
                      >
                        <div
                          className="h-full rounded-full bg-green-600"
                          style={{ width: `${course.percent}%` }}
                        />
                      </div>
                      <p className="mt-2 text-sm text-gray-600">
                        {course.completed} of {course.total} lessons
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="badges-heading">
            <h2
              id="badges-heading"
              className="mb-3 text-xl font-bold text-gray-900"
            >
              Badges
            </h2>
            {badges.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-300 bg-white p-5 text-gray-600">
                New badges are coming soon.
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {badges.map((badge) => (
                  <li
                    key={badge.code}
                    className={`rounded-xl border p-4 ${
                      badge.earned
                        ? "border-amber-200 bg-amber-50 text-gray-900"
                        : "border-gray-200 bg-gray-100 text-gray-500 grayscale"
                    }`}
                  >
                    <span className="text-2xl" aria-hidden="true">
                      {badge.earned ? badge.icon : "🔒"}
                    </span>
                    <h3 className="mt-2 font-semibold">{badge.name}</h3>
                    <p className="mt-1 text-sm">{badge.description}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form action={logout} className="pt-2">
            <button
              type="submit"
              className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 hover:bg-gray-50"
            >
              Log out
            </button>
          </form>
        </div>
      </main>
      <StudentNav active="home" />
    </>
  );
}

async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (error) {
    throw new Error(`Could not load your profile: ${error.message}`);
  }

  const fullName = String(
    profile.full_name || user.user_metadata.full_name || "there",
  );
  const role = String(profile.role);
  const roleMessage =
    role === "student"
      ? "Keep learning and earning points as you progress."
      : role === "lecturer"
        ? "Manage your courses and support your students."
        : role === "admin"
          ? "Manage the learning platform and its users."
          : "Explore your learning dashboard.";

  if (role === "student") {
    return <StudentHome userId={user.id} fullName={fullName} />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <section className="w-full max-w-xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {fullName}
          </h1>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
            Role: {role}
          </span>
        </div>

        <p className="mt-4 text-gray-600">{roleMessage}</p>

        {(role === "lecturer" || role === "admin") && (
          <Link
            href="/lecturer"
            className="mt-6 inline-flex rounded-md bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
          >
            Manage my courses
          </Link>
        )}

        <form action={logout} className="mt-6">
          <button
            type="submit"
            className="rounded-md border border-gray-300 px-4 py-2 font-medium text-gray-700 hover:bg-gray-50"
          >
            Log out
          </button>
        </form>
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
          <p className="rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-600">
            Loading your dashboard...
          </p>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
