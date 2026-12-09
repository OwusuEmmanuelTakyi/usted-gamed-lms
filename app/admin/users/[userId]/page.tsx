import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AdminNav from "@/src/components/AdminNav";
import {
  levelFromXp,
  levelProgress,
  levelTitle,
} from "@/src/lib/gamification";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import RoleForm from "../role-form";

type UserDetailPageProps = {
  params: Promise<{ userId: string }>;
};

type UserRole = "student" | "lecturer" | "admin";

type UserProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  created_at: string;
};

type StudentStats = {
  total_xp: number;
  current_streak: number;
};

type Enrollment = {
  course_id: string;
  enrolled_at: string;
};

type Course = {
  id: string;
  title: string;
  is_published: boolean;
  created_at: string;
};

type CourseModule = {
  id: string;
  course_id: string;
};

type Lesson = {
  id: string;
  module_id: string;
};

type LessonProgress = {
  lesson_id: string;
};

type QuizAttempt = {
  lesson_id: string;
  score: number;
  total: number;
};

type EarnedBadge = {
  badge_code: string;
  earned_at: string;
};

type Badge = {
  code: string;
  name: string;
  icon: string;
};

type XpEvent = {
  id: string;
  action: string;
  points: number;
  created_at: string;
};

type CourseEnrollment = {
  course_id: string;
  student_id: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const roleStyles: Record<UserRole, string> = {
  student: "bg-usted-cream text-usted-burgundy ring-usted-burgundy/20",
  lecturer: "bg-usted-gold/25 text-usted-charcoal ring-usted-gold",
  admin: "bg-usted-burgundy text-white ring-usted-burgundy",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Accra",
  });
}

function activityLabel(action: string): string {
  switch (action) {
    case "lesson_complete":
      return "Completed a lesson";
    case "course_complete":
      return "Finished a course";
    case "quiz_pass":
      return "Passed a quiz";
    case "quiz_perfect":
      return "Perfect quiz score";
    default:
      return "Earned XP";
  }
}

async function StudentDetails({ userId }: { userId: string }) {
  const supabase = await createClient();
  const [
    statsResult,
    enrollmentsResult,
    progressResult,
    attemptsResult,
    earnedBadgesResult,
    activityResult,
  ] = await Promise.all([
    supabase
      .from("student_stats")
      .select("total_xp, current_streak")
      .eq("student_id", userId)
      .maybeSingle(),
    supabase
      .from("enrollments")
      .select("course_id, enrolled_at")
      .eq("student_id", userId)
      .order("enrolled_at", { ascending: false }),
    supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("student_id", userId),
    supabase
      .from("quiz_attempts")
      .select("lesson_id, score, total")
      .eq("student_id", userId),
    supabase
      .from("user_badges")
      .select("badge_code, earned_at")
      .eq("student_id", userId)
      .order("earned_at", { ascending: false }),
    supabase
      .from("xp_events")
      .select("id, action, points, created_at")
      .eq("student_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  if (statsResult.error) {
    throw new Error("Could not load student stats. Please try again.");
  }
  if (enrollmentsResult.error) {
    throw new Error("Could not load student enrolments. Please try again.");
  }
  if (progressResult.error) {
    throw new Error("Could not load lesson progress. Please try again.");
  }
  if (attemptsResult.error) {
    throw new Error("Could not load quiz results. Please try again.");
  }
  if (earnedBadgesResult.error) {
    throw new Error("Could not load earned badges. Please try again.");
  }
  if (activityResult.error) {
    throw new Error("Could not load recent activity. Please try again.");
  }

  const stats = statsResult.data as StudentStats | null;
  const enrollments = (enrollmentsResult.data ?? []) as Enrollment[];
  const progressRows = (progressResult.data ?? []) as LessonProgress[];
  const attempts = (attemptsResult.data ?? []) as QuizAttempt[];
  const earnedBadges = (earnedBadgesResult.data ?? []) as EarnedBadge[];
  const activity = (activityResult.data ?? []) as XpEvent[];

  const courseIds = [...new Set(enrollments.map((enrollment) => enrollment.course_id))];
  let courses: Course[] = [];
  let modules: CourseModule[] = [];

  if (courseIds.length > 0) {
    const [coursesResult, modulesResult] = await Promise.all([
      supabase
        .from("courses")
        .select("id, title, is_published, created_at")
        .in("id", courseIds),
      supabase.from("modules").select("id, course_id").in("course_id", courseIds),
    ]);

    if (coursesResult.error) {
      throw new Error("Could not load enrolled courses. Please try again.");
    }
    if (modulesResult.error) {
      throw new Error("Could not load course modules. Please try again.");
    }

    courses = (coursesResult.data ?? []) as Course[];
    modules = (modulesResult.data ?? []) as CourseModule[];
  }

  const moduleIds = modules.map((courseModule) => courseModule.id);
  let lessons: Lesson[] = [];
  if (moduleIds.length > 0) {
    const { data, error } = await supabase
      .from("lessons")
      .select("id, module_id")
      .in("module_id", moduleIds);

    if (error) {
      throw new Error("Could not load course lessons. Please try again.");
    }

    lessons = (data ?? []) as Lesson[];
  }

  const moduleCourseId = new Map(
    modules.map((courseModule) => [courseModule.id, courseModule.course_id]),
  );
  const completedLessonIds = new Set(
    progressRows.map((progressRow) => progressRow.lesson_id),
  );
  const lessonCountsByCourse = new Map<
    string,
    { done: number; total: number }
  >();

  for (const lesson of lessons) {
    const courseId = moduleCourseId.get(lesson.module_id);
    if (!courseId) {
      continue;
    }

    const counts = lessonCountsByCourse.get(courseId) ?? { done: 0, total: 0 };
    counts.total += 1;
    if (completedLessonIds.has(lesson.id)) {
      counts.done += 1;
    }
    lessonCountsByCourse.set(courseId, counts);
  }

  const badgeCodes = [...new Set(earnedBadges.map((badge) => badge.badge_code))];
  let badges: Badge[] = [];
  if (badgeCodes.length > 0) {
    const { data, error } = await supabase
      .from("badges")
      .select("code, name, icon")
      .in("code", badgeCodes);

    if (error) {
      throw new Error("Could not load badge details. Please try again.");
    }

    badges = (data ?? []) as Badge[];
  }

  const badgeByCode = new Map(badges.map((badge) => [badge.code, badge]));
  const totalXp = stats?.total_xp ?? 0;
  const level = levelFromXp(totalXp);
  const progress = levelProgress(totalXp);
  const bestScoreByLesson = new Map<string, number>();

  for (const attempt of attempts) {
    if (attempt.total <= 0) {
      continue;
    }

    const percentage = (attempt.score / attempt.total) * 100;
    const currentBest = bestScoreByLesson.get(attempt.lesson_id);
    if (currentBest === undefined || percentage > currentBest) {
      bestScoreByLesson.set(attempt.lesson_id, percentage);
    }
  }

  const averageBestScore =
    bestScoreByLesson.size === 0
      ? null
      : Math.round(
          [...bestScoreByLesson.values()].reduce(
            (total, percentage) => total + percentage,
            0,
          ) / bestScoreByLesson.size,
        );
  const courseById = new Map(courses.map((course) => [course.id, course]));

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-usted-burgundy/10 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-gray-600">Learning level</p>
          <p className="mt-2 text-2xl font-bold text-usted-charcoal">
            Level {level} · {levelTitle(level)}
          </p>
          <p className="mt-1 text-sm text-gray-600">
            {totalXp.toLocaleString()} total XP
          </p>
          <div
            role="progressbar"
            aria-label="Progress to next level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100"
          >
            <div
              className="h-full rounded-full bg-usted-gold"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-gray-600">
            {progress.xpToNext.toLocaleString()} XP to level {level + 1}
          </p>
        </div>
        <div className="flex flex-col justify-center rounded-2xl border border-usted-burgundy/10 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-gray-600">Current streak</p>
          <p className="mt-2 text-3xl font-bold text-usted-burgundy">
            {stats?.current_streak ?? 0} days
          </p>
          <p className="mt-1 text-sm text-gray-600">
            Consecutive learning days recorded
          </p>
        </div>
      </section>

      <section
        aria-labelledby="student-courses-heading"
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="student-courses-heading"
          className="text-xl font-bold text-usted-charcoal"
        >
          Courses
        </h2>
        {enrollments.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">
            This student is not enrolled in any courses yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {enrollments.map((enrollment) => {
              const course = courseById.get(enrollment.course_id);
              if (!course) {
                return null;
              }

              const counts = lessonCountsByCourse.get(course.id) ?? {
                done: 0,
                total: 0,
              };
              const percent =
                counts.total === 0
                  ? 0
                  : Math.round((counts.done / counts.total) * 100);

              return (
                <li
                  key={course.id}
                  className="rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-bold text-usted-charcoal">
                      {course.title}
                    </h3>
                    <span className="text-sm text-gray-600">
                      Enrolled {formatDate(enrollment.enrolled_at)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-gray-700">
                      {counts.done} of {counts.total} lessons
                    </span>
                    <span className="font-semibold text-usted-burgundy">
                      {percent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${course.title} lesson progress`}
                    aria-valuemin={0}
                    aria-valuemax={counts.total}
                    aria-valuenow={counts.done}
                    className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100"
                  >
                    <div
                      className="h-full rounded-full bg-usted-burgundy"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="quiz-results-heading"
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="quiz-results-heading"
          className="text-xl font-bold text-usted-charcoal"
        >
          Quiz results
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-usted-cream p-4">
            <p className="text-2xl font-bold tabular-nums text-usted-burgundy">
              {attempts.length}
            </p>
            <p className="mt-1 text-sm text-gray-600">Attempts</p>
          </div>
          <div className="rounded-xl bg-usted-cream p-4">
            <p className="text-2xl font-bold tabular-nums text-usted-burgundy">
              {averageBestScore === null ? "–" : `${averageBestScore}%`}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Average best score per lesson
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="earned-badges-heading"
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="earned-badges-heading"
          className="text-xl font-bold text-usted-charcoal"
        >
          Badges
        </h2>
        {earnedBadges.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">
            No badges earned yet.
          </p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-3">
            {earnedBadges.map((earnedBadge) => {
              const badge = badgeByCode.get(earnedBadge.badge_code);
              if (!badge) {
                return null;
              }

              return (
                <li
                  key={badge.code}
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-usted-cream px-4 py-2 text-sm font-semibold text-usted-charcoal"
                  title={`Earned ${formatDate(earnedBadge.earned_at)}`}
                >
                  <span className="text-xl" aria-hidden="true">
                    {badge.icon}
                  </span>
                  {badge.name}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="recent-activity-heading"
        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2
          id="recent-activity-heading"
          className="text-xl font-bold text-usted-charcoal"
        >
          Recent activity
        </h2>
        {activity.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">
            No recent activity to show.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-gray-100">
            {activity.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="font-semibold text-usted-charcoal">
                    {activityLabel(event.action)}
                  </p>
                  <p className="text-sm text-gray-600">
                    {formatDate(event.created_at)}
                  </p>
                </div>
                <span className="font-bold tabular-nums text-usted-burgundy">
                  {event.points > 0 ? "+" : ""}
                  {event.points} XP
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

async function StaffCourses({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, is_published, created_at")
    .eq("lecturer_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("Could not load owned courses. Please try again.");
  }

  const courses = (data ?? []) as Course[];
  const courseIds = courses.map((course) => course.id);
  let enrollments: CourseEnrollment[] = [];

  if (courseIds.length > 0) {
    const { data: enrollmentData, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("course_id, student_id")
      .in("course_id", courseIds);

    if (enrollmentError) {
      throw new Error("Could not load course enrolments. Please try again.");
    }

    enrollments = (enrollmentData ?? []) as CourseEnrollment[];
  }

  const studentsByCourse = new Map<string, Set<string>>();
  for (const enrollment of enrollments) {
    const students = studentsByCourse.get(enrollment.course_id) ?? new Set();
    students.add(enrollment.student_id);
    studentsByCourse.set(enrollment.course_id, students);
  }

  return (
    <section
      aria-labelledby="owned-courses-heading"
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2
        id="owned-courses-heading"
        className="text-xl font-bold text-usted-charcoal"
      >
        Courses
      </h2>
      {courses.length === 0 ? (
        <p className="mt-3 text-sm text-gray-600">
          This user does not own any courses.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {courses.map((course) => (
            <li
              key={course.id}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <Link
                  href={`/lecturer/courses/${course.id}`}
                  className="break-words font-bold text-usted-burgundy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                >
                  {course.title}
                </Link>
                <p className="mt-1 text-sm text-gray-600">
                  {studentsByCourse.get(course.id)?.size ?? 0} students
                </p>
              </div>
              <span
                className={`inline-flex min-h-8 w-fit items-center rounded-full px-3 py-1 text-xs font-bold ${
                  course.is_published
                    ? "bg-green-50 text-green-800"
                    : "bg-usted-cream text-usted-charcoal"
                }`}
              >
                {course.is_published ? "Published" : "Draft"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function UserDetailContent({ params }: UserDetailPageProps) {
  const { userId } = await params;
  const admin = await requireRole(["admin"]);

  if (!uuidPattern.test(userId)) {
    notFound();
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Could not load this user's profile. Please try again.");
  }
  if (!data) {
    notFound();
  }

  const profile = data as UserProfile;
  const name = profile.full_name?.trim() || "Unnamed user";
  const isCurrentAdmin = userId === admin.userId;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AdminNav active="users" />

      <Link
        href="/admin/users"
        className="inline-flex min-h-11 items-center rounded-xl border border-usted-burgundy/20 bg-white px-4 py-2 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
      >
        ← Back to users
      </Link>

      <header className="flex flex-col gap-5 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-bold tracking-tight text-usted-charcoal sm:text-3xl">
              {name}
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ring-inset ${roleStyles[profile.role]}`}
            >
              {profile.role}
            </span>
            {isCurrentAdmin && (
              <span className="text-sm font-semibold text-gray-500">(you)</span>
            )}
          </div>
          <p className="mt-2 break-all text-sm text-gray-600">
            {profile.email ?? "No email available"}
          </p>
          <p className="mt-1 text-sm text-gray-600">
            Joined {formatDate(profile.created_at)}
          </p>
        </div>
        {!isCurrentAdmin && (
          <RoleForm
            userId={profile.id}
            userName={name}
            currentRole={profile.role}
          />
        )}
      </header>

      {profile.role === "student" ? (
        <StudentDetails userId={userId} />
      ) : (
        <StaffCourses userId={userId} />
      )}
    </div>
  );
}

export default function UserDetailPage({ params }: UserDetailPageProps) {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <p className="mx-auto max-w-5xl rounded-2xl bg-white p-6 text-gray-600 shadow-sm">
            Loading user profile...
          </p>
        }
      >
        <UserDetailContent params={params} />
      </Suspense>
    </main>
  );
}
