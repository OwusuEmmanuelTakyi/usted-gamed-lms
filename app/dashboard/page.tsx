import Image from "next/image";
import Link from "next/link";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import StudentNav from "@/src/components/StudentNav";
import NotificationBell from "@/src/components/ui/NotificationBell";
import { formatDueDate, dueStatus } from "@/src/lib/assignments";
import { requestTimestamp } from "@/src/lib/chat";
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

  // Find the student's weakest quiz lessons for the revision card.
  const { data: quizAttempts, error: quizAttemptsError } = await supabase
    .from("quiz_attempts")
    .select("lesson_id, score, total")
    .eq("student_id", userId);

  if (quizAttemptsError) {
    throw new Error("Could not load your quiz scores. Please try again.");
  }

  const bestScoreByLesson = new Map<string, number>();
  for (const attempt of quizAttempts) {
    if (attempt.total <= 0) {
      continue;
    }

    const percentage = (attempt.score / attempt.total) * 100;
    const currentBest = bestScoreByLesson.get(attempt.lesson_id);
    if (currentBest === undefined || percentage > currentBest) {
      bestScoreByLesson.set(attempt.lesson_id, percentage);
    }
  }

  const weakLessons = [...bestScoreByLesson.entries()]
    .filter(([, percentage]) => percentage < 60)
    .sort((first, second) => first[1] - second[1])
    .slice(0, 3);

  type RevisionLesson = {
    lessonId: string;
    title: string;
    courseId: string;
    percentage: number;
  };

  let revisionLessons: RevisionLesson[] = [];
  if (weakLessons.length > 0) {
    const weakLessonIds = weakLessons.map(([lessonId]) => lessonId);
    const { data: revisionLessonRows, error: revisionLessonsError } =
      await supabase
        .from("lessons")
        .select("id, title, module_id")
        .in("id", weakLessonIds);

    if (revisionLessonsError) {
      throw new Error("Could not load lessons to revise. Please try again.");
    }

    const revisionModuleIds = [
      ...new Set(revisionLessonRows.map((lesson) => lesson.module_id)),
    ];
    let revisionModuleRows: Array<{ id: string; course_id: string }> = [];

    if (revisionModuleIds.length > 0) {
      const { data, error } = await supabase
        .from("modules")
        .select("id, course_id")
        .in("id", revisionModuleIds);

      if (error) {
        throw new Error("Could not load your revision courses. Please try again.");
      }
      revisionModuleRows = data;
    }

    const courseIdByModuleId = new Map(
      revisionModuleRows.map((courseModule) => [
        courseModule.id,
        courseModule.course_id,
      ]),
    );
    const percentageByLessonId = new Map(weakLessons);

    revisionLessons = revisionLessonRows.flatMap((lesson) => {
      const courseId = courseIdByModuleId.get(lesson.module_id);
      const percentage = percentageByLessonId.get(lesson.id);
      if (!courseId || percentage === undefined) {
        return [];
      }

      return [
        {
          lessonId: lesson.id,
          title: lesson.title,
          courseId,
          percentage: Math.round(percentage),
        },
      ];
    }).sort((first, second) =>
      first.percentage - second.percentage,
    );
  }

  // Assignments not handed in yet, soonest deadline first. Optional: if
  // the query fails the rest of the dashboard still shows.
  type DueAssignment = {
    id: string;
    course_id: string;
    title: string;
    due_at: string | null;
  };
  let dueAssignments: DueAssignment[] = [];
  const dueNow = requestTimestamp();
  if (visibleCourseIds.length > 0) {
    const [{ data: assignmentRows }, { data: mySubmissions }] = await Promise.all([
      supabase
        .from("course_assignments")
        .select("id, course_id, title, due_at, allow_late")
        .in("course_id", visibleCourseIds)
        .order("due_at", { ascending: true, nullsFirst: false })
        .limit(50),
      supabase
        .from("course_assignment_submissions")
        .select("assignment_id")
        .eq("student_id", userId),
    ]);
    const handedIn = new Set((mySubmissions ?? []).map((row) => row.assignment_id));
    dueAssignments = (assignmentRows ?? [])
      .filter(
        (assignment) =>
          !handedIn.has(assignment.id) &&
          (assignment.allow_late ||
            !assignment.due_at ||
            Date.parse(assignment.due_at) >= dueNow),
      )
      .slice(0, 3);
  }
  const courseTitleById = new Map(courses.map((course) => [course.id, course.title]));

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
      <main className="min-h-screen bg-usted-cream px-4 pb-28 pt-5 sm:pt-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="rounded-xl bg-white px-2 py-1 shadow-sm">
              <Image
                src="/usted-learnai-logo.svg"
                alt="USTED LearnAI"
                width={520}
                height={128}
                className="h-11 w-auto"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-white px-3 py-2 text-xs font-bold uppercase tracking-wide text-usted-burgundy shadow-sm sm:inline">
                Student space
              </span>
              <NotificationBell />
            </div>
          </div>
          <header>
            <h1 className="text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
              Hi {firstName} 👋
            </h1>
            <p className="mt-2 text-gray-700">
              Keep learning, growing, and collecting badges.
            </p>
          </header>

          <section
            aria-label="Your level and XP"
            className="rounded-3xl border border-usted-burgundy/10 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-usted-burgundy text-3xl font-extrabold text-usted-gold">
                {level.level}
              </span>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-usted-burgundy">
                  Level {level.level}
                </p>
                <h2 className="text-xl font-bold text-usted-charcoal">
                  {levelTitle(level.level)}
                </h2>
              </div>
            </div>
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-gray-700">
                <span>{stats.total_xp} total XP</span>
                <span>{level.percent}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="XP progress to next level"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={level.percent}
                className="h-3 overflow-hidden rounded-full bg-usted-burgundy/10"
              >
                <div
                  className="h-full rounded-full bg-usted-burgundy"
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
            className="rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6"
          >
            <h2 className="text-xl font-bold text-usted-burgundy-deep">
              🔥 {streak}-day streak
            </h2>
            <p className="mt-2 text-usted-charcoal">
              {isDoneToday
                ? "Done for today ✅"
                : streak > 0
                  ? "Complete a lesson today to keep your streak!"
                  : "Complete a lesson to start your streak"}
            </p>
          </section>

          <section
            aria-label="Continue your learning"
            className="rounded-3xl bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-5 text-white shadow-lg sm:p-6"
          >
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-usted-gold">
              Your next step
            </p>
            <Link
              href={
                courseToContinue
                  ? `/courses/${courseToContinue.id}/lessons/${courseToContinue.nextLesson?.id}`
                  : "/courses"
              }
              className="flex min-h-14 items-center justify-center rounded-xl bg-usted-gold px-5 py-4 text-center text-lg font-bold text-usted-charcoal motion-safe:transition-colors hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {continueLabel}
            </Link>
            {courseToContinue?.nextLesson ? (
              <p className="mt-3 text-center text-sm text-white/90">
                Up next: {courseToContinue.nextLesson.title} ·{" "}
                {courseToContinue.title}
              </p>
            ) : (
              <p className="mt-3 text-center text-sm text-white/90">
                {enrollments.length === 0
                  ? "Choose a course and start earning XP."
                  : "You finished every course. Keep exploring!"}
              </p>
            )}
          </section>

          {dueAssignments.length > 0 && (
            <section
              aria-labelledby="due-heading"
              className="rounded-3xl border border-usted-burgundy/10 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2 id="due-heading" className="text-xl font-bold text-usted-charcoal">
                Due soon 📝
              </h2>
              <ul className="mt-4 space-y-3">
                {dueAssignments.map((assignment) => {
                  const due = dueStatus(assignment.due_at, dueNow);
                  return (
                    <li key={assignment.id}>
                      <Link
                        href={`/courses/${assignment.course_id}/assignments/${assignment.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-usted-cream p-4 motion-safe:transition-colors hover:border-usted-burgundy/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                      >
                        <span className="min-w-0">
                          <span className="block font-semibold text-gray-900 wrap-break-word">
                            {assignment.title}
                          </span>
                          <span className="mt-1 block text-sm text-gray-600">
                            {courseTitleById.get(assignment.course_id)}
                            {assignment.due_at && ` · ${formatDueDate(assignment.due_at)}`}
                          </span>
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            due.tone === "red"
                              ? "bg-red-100 text-red-800"
                              : due.tone === "amber"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-white text-usted-burgundy"
                          }`}
                        >
                          {due.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {revisionLessons.length > 0 && (
            <section
              aria-labelledby="revision-heading"
              className="rounded-3xl border border-usted-burgundy/10 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2
                id="revision-heading"
                className="text-xl font-bold text-usted-charcoal"
              >
                Revise this next 📖
              </h2>
              <ul className="mt-4 space-y-3">
                {revisionLessons.map((lesson) => (
                  <li
                    key={lesson.lessonId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-usted-cream p-4"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {lesson.title}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        Best score: {lesson.percentage}%
                      </p>
                    </div>
                    <Link
                      href={`/courses/${lesson.courseId}/lessons/${lesson.lessonId}`}
                      className="inline-flex min-h-11 items-center rounded-xl bg-usted-burgundy px-4 py-2 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                    >
                      Review
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="my-courses-heading">
            <h2
              id="my-courses-heading"
              className="mb-3 text-xl font-bold text-usted-charcoal"
            >
              My courses
            </h2>
            {courseProgress.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-usted-burgundy/25 bg-white p-5 text-gray-700">
                Your enrolled courses will appear here.
              </p>
            ) : (
              <ul className="space-y-3">
                {courseProgress.map((course) => (
                  <li key={course.id}>
                    <Link
                      href={`/courses/${course.id}`}
                      className="block rounded-2xl border border-gray-200 bg-white p-4 shadow-sm motion-safe:transition-colors hover:border-usted-burgundy/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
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
                          className="h-full rounded-full bg-usted-burgundy"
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
              className="mb-3 text-xl font-bold text-usted-charcoal"
            >
              Badges
            </h2>
            {badges.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-usted-burgundy/25 bg-white p-5 text-gray-700">
                New badges are coming soon.
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {badges.map((badge) => (
                  <li
                    key={badge.code}
                    className={`rounded-2xl border p-4 ${
                      badge.earned
                        ? "border-amber-300 bg-amber-50 text-gray-900"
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

        </div>
      </main>
      <StudentNav active="home" />
    </>
  );
}

type StaffDashboardProps = {
  fullName: string;
};

async function AdminDashboard({ fullName }: StaffDashboardProps) {
  const supabase = await createClient();
  const [courses, students, lecturers, enrollments] = await Promise.all([
    supabase.from("courses").select("id", { count: "exact", head: true }),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "lecturer"),
    supabase.from("enrollments").select("id", { count: "exact", head: true }),
  ]);

  if (
    courses.error ||
    students.error ||
    lecturers.error ||
    enrollments.error
  ) {
    throw new Error("Could not load the platform overview. Please try again.");
  }

  const firstName = fullName.trim().split(/\s+/)[0] || "there";
  const metrics = [
    { label: "Courses", value: courses.count ?? 0, icon: "📚" },
    { label: "Students", value: students.count ?? 0, icon: "🎓" },
    { label: "Lecturers", value: lecturers.count ?? 0, icon: "🧑‍🏫" },
    { label: "Enrollments", value: enrollments.count ?? 0, icon: "📝" },
  ];

  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-4">
            <Image
              src="/usted-learnai-logo.svg"
              alt="USTED LearnAI"
              width={520}
              height={128}
              className="h-11 w-auto"
            />
            <div className="hidden border-l border-gray-200 pl-4 sm:block">
              <p className="text-xs font-bold uppercase tracking-wider text-usted-burgundy">
                Admin workspace
              </p>
              <p className="mt-1 text-sm text-gray-600">Platform overview</p>
            </div>
          </div>
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center rounded-xl border border-usted-burgundy/20 px-4 py-2 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Profile
          </Link>
        </header>

        <section className="rounded-3xl bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-6 text-white shadow-lg sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-gold">
            Admin overview
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome, {firstName}
          </h1>
          <p className="mt-3 max-w-2xl text-white/90">
            Here is a quick look at the learning community and course activity.
          </p>
          <div className="mt-6">
            <Link
              href="/admin"
              className="inline-flex min-h-14 items-center rounded-xl bg-usted-gold px-5 py-3 font-bold text-usted-charcoal motion-safe:transition-colors hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Open admin area <span className="ml-2" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section aria-label="Platform totals">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

        <section
          aria-labelledby="admin-actions-heading"
          className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2
            id="admin-actions-heading"
            className="text-xl font-bold text-usted-charcoal"
          >
            Quick actions
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Jump straight to the tools you use most.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link
              href="/lecturer"
              className="flex min-h-14 items-center justify-between rounded-xl bg-usted-burgundy px-5 py-4 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              Manage courses <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/lecturer/courses/new"
              className="flex min-h-14 items-center justify-between rounded-xl border border-usted-burgundy/20 bg-usted-cream px-5 py-4 font-bold text-usted-burgundy motion-safe:transition-colors hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              Create a course <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/admin/users"
              className="flex min-h-14 items-center justify-between rounded-xl border border-usted-burgundy/20 bg-usted-cream px-5 py-4 font-bold text-usted-burgundy motion-safe:transition-colors hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              Manage users <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

function LecturerWelcome({ fullName }: StaffDashboardProps) {
  const firstName = fullName.trim().split(/\s+/)[0] || "there";

  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-4 shadow-sm sm:p-6">
          <Image
            src="/usted-learnai-logo.svg"
            alt="USTED LearnAI"
            width={520}
            height={128}
            className="h-11 w-auto"
          />
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center rounded-xl border border-usted-burgundy/20 px-4 py-2 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Profile
          </Link>
        </header>

        <section className="rounded-3xl bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-6 text-white shadow-lg sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-gold">
            Lecturer workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome, {firstName}
          </h1>
          <p className="mt-3 max-w-2xl text-white/90">
            Create and organize courses, update lessons, and help your
            students keep moving forward.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/lecturer"
              className="inline-flex min-h-14 items-center rounded-xl bg-usted-gold px-5 py-3 font-bold text-usted-charcoal motion-safe:transition-colors hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Open teaching dashboard
            </Link>
            <Link
              href="/lecturer/courses/new"
              className="inline-flex min-h-14 items-center rounded-xl border border-white/40 px-5 py-3 font-bold text-white motion-safe:transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Create a course
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

async function DashboardContent() {
  // Everything below depends on who is signed in and today's date,
  // so render it at request time rather than during prerender.
  await io();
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
  if (role === "student") {
    return <StudentHome userId={user.id} fullName={fullName} />;
  }

  if (role === "admin") {
    return <AdminDashboard fullName={fullName} />;
  }

  if (role === "lecturer") {
    return <LecturerWelcome fullName={fullName} />;
  }

  return redirect("/login");
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-usted-cream px-4 py-12">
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
