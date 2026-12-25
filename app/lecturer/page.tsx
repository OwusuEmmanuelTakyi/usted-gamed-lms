import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import {
  Avatar,
  buttonStyles,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  PageSkeleton,
  StatCard,
  StatusPill,
} from "@/src/components/ui/ui";
import { requireRole } from "@/src/lib/auth";
import {
  inboxTime,
  requestTimestamp,
  type ConversationSummary,
} from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";

type CourseRow = {
  id: string;
  title: string;
  description: string | null;
  is_published: boolean;
  created_at: string;
};

// What a course still needs, so the lecturer always sees the next step.
function nextStep(
  course: CourseRow,
  modules: number,
  lessons: number,
  students: number,
): { text: string; tone: "amber" | "stone" | "green" } {
  if (modules === 0) {
    return { text: "Add your first module to start building.", tone: "amber" };
  }
  if (lessons === 0) {
    return { text: "Add a lesson so students have something to learn.", tone: "amber" };
  }
  if (!course.is_published) {
    return { text: "Looks ready. Publish it so students can enrol.", tone: "amber" };
  }
  if (students === 0) {
    return { text: "Published. Share it with your class to get enrolments.", tone: "stone" };
  }
  return { text: "Live and running.", tone: "green" };
}

async function LecturerDashboard() {
  const user = await requireRole(["lecturer", "admin"]);
  const now = requestTimestamp();
  const supabase = await createClient();
  const isAdmin = user.role === "admin";

  let coursesQuery = supabase
    .from("courses")
    .select("id, title, description, is_published, created_at");
  if (!isAdmin) {
    coursesQuery = coursesQuery.eq("lecturer_id", user.userId);
  }

  const [coursesResult, conversationsResult] = await Promise.all([
    coursesQuery.order("created_at", { ascending: false }),
    supabase.rpc("get_my_course_conversations", { p_conversation_id: null }),
  ]);

  if (coursesResult.error) {
    throw new Error("Could not load your courses. Please try again.");
  }

  const courses = (coursesResult.data ?? []) as CourseRow[];
  // Chat is optional here: if it isn't set up yet, the dashboard still works.
  const conversations = conversationsResult.error
    ? []
    : ((conversationsResult.data ?? []) as ConversationSummary[]);
  const courseIds = courses.map((course) => course.id);

  const studentsByCourse = new Map<string, number>();
  const modulesByCourse = new Map<string, number>();
  const lessonsByCourse = new Map<string, number>();
  const uniqueStudents = new Set<string>();

  if (courseIds.length > 0) {
    const [enrollmentsResult, modulesResult] = await Promise.all([
      supabase.from("enrollments").select("course_id, student_id").in("course_id", courseIds),
      supabase.from("modules").select("id, course_id").in("course_id", courseIds),
    ]);
    if (enrollmentsResult.error || modulesResult.error) {
      throw new Error("Could not load course details. Please try again.");
    }

    for (const row of enrollmentsResult.data ?? []) {
      studentsByCourse.set(row.course_id, (studentsByCourse.get(row.course_id) ?? 0) + 1);
      uniqueStudents.add(row.student_id);
    }

    const courseByModule = new Map<string, string>();
    for (const row of modulesResult.data ?? []) {
      courseByModule.set(row.id, row.course_id);
      modulesByCourse.set(row.course_id, (modulesByCourse.get(row.course_id) ?? 0) + 1);
    }

    if (courseByModule.size > 0) {
      const { data: lessonRows, error: lessonsError } = await supabase
        .from("lessons")
        .select("module_id")
        .in("module_id", [...courseByModule.keys()]);
      if (lessonsError) {
        throw new Error("Could not load lessons. Please try again.");
      }
      for (const row of lessonRows ?? []) {
        const courseId = courseByModule.get(row.module_id);
        if (courseId) {
          lessonsByCourse.set(courseId, (lessonsByCourse.get(courseId) ?? 0) + 1);
        }
      }
    }
  }

  const published = courses.filter((course) => course.is_published).length;
  const totalLessons = [...lessonsByCourse.values()].reduce((sum, n) => sum + n, 0);
  const unread = conversations.reduce((sum, item) => sum + item.unread_count, 0);
  const recent = conversations.slice(0, 5);
  const firstName = user.fullName.trim().split(/\s+/)[0] || "there";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={isAdmin ? "Teaching studio · admin view" : "Teaching studio"}
        title={`Welcome back, ${firstName}`}
        description={
          isAdmin
            ? "You can see and edit every course on the platform."
            : "Build your courses, follow your students' progress and answer their questions."
        }
        actions={
          <>
            <Link href="/lecturer/messages" className={buttonStyles.secondary}>
              <Icon name="message" className="h-4 w-4" />
              Messages
              {unread > 0 && (
                <span className="rounded-full bg-usted-burgundy px-1.5 text-xs font-bold text-white">
                  {unread}
                </span>
              )}
            </Link>
            <Link href="/lecturer/courses/new" className={buttonStyles.primary}>
              <Icon name="plus" className="h-4 w-4" />
              New course
            </Link>
          </>
        }
      />

      <section aria-labelledby="totals-heading">
        <h2 id="totals-heading" className="sr-only">
          Your totals
        </h2>
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Courses"
            value={courses.length}
            icon="book"
            hint={`${published} published · ${courses.length - published} draft`}
          />
          <StatCard
            label="Students"
            value={uniqueStudents.size}
            icon="graduation"
            tone="gold"
            hint="Enrolled across your courses"
          />
          <StatCard
            label="Lessons"
            value={totalLessons}
            icon="layers"
            tone="stone"
            hint="Across all modules"
          />
          <StatCard
            label="Unread messages"
            value={unread}
            icon="message"
            tone={unread > 0 ? "burgundy" : "green"}
            hint={unread > 0 ? "Students are waiting for a reply" : "You're all caught up"}
          />
        </dl>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <section aria-labelledby="courses-heading" className="space-y-4 xl:col-span-2">
          <div className="flex items-end justify-between gap-3">
            <h2 id="courses-heading" className="text-lg font-bold text-usted-charcoal">
              {isAdmin ? "All courses" : "Your courses"}
            </h2>
            <span className="text-sm text-stone-500">
              {courses.length} {courses.length === 1 ? "course" : "courses"}
            </span>
          </div>

          {courses.length === 0 ? (
            <Card as="div">
              <EmptyState
                icon="book"
                title="Create your first course"
                description="Start with a title. You can add modules, lessons and quizzes step by step, and publish when it's ready."
                action={
                  <Link href="/lecturer/courses/new" className={buttonStyles.primary}>
                    <Icon name="plus" className="h-4 w-4" />
                    New course
                  </Link>
                }
              />
            </Card>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {courses.map((course) => {
                const students = studentsByCourse.get(course.id) ?? 0;
                const modules = modulesByCourse.get(course.id) ?? 0;
                const lessons = lessonsByCourse.get(course.id) ?? 0;
                const step = nextStep(course, modules, lessons, students);

                return (
                  <li key={course.id}>
                    <Card
                      as="article"
                      aria-labelledby={`course-${course.id}`}
                      className="flex h-full flex-col motion-safe:transition hover:border-usted-burgundy/30 hover:shadow-md"
                    >
                      <div className="flex-1 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3
                            id={`course-${course.id}`}
                            className="wrap-break-word text-base font-bold leading-snug text-usted-charcoal"
                          >
                            <Link
                              href={`/lecturer/courses/${course.id}`}
                              className="rounded-sm hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                            >
                              {course.title}
                            </Link>
                          </h3>
                          <StatusPill tone={course.is_published ? "green" : "amber"}>
                            {course.is_published ? "Published" : "Draft"}
                          </StatusPill>
                        </div>
                        {course.description && (
                          <p className="mt-2 line-clamp-2 text-sm text-stone-600">
                            {course.description}
                          </p>
                        )}
                        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">
                          <div className="flex items-center gap-1.5">
                            <dt><Icon name="graduation" className="h-4 w-4 text-stone-400" /><span className="sr-only">Students</span></dt>
                            <dd><span className="font-semibold text-usted-charcoal">{students}</span> {students === 1 ? "student" : "students"}</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <dt><Icon name="layers" className="h-4 w-4 text-stone-400" /><span className="sr-only">Modules</span></dt>
                            <dd><span className="font-semibold text-usted-charcoal">{modules}</span> {modules === 1 ? "module" : "modules"}</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <dt><Icon name="book" className="h-4 w-4 text-stone-400" /><span className="sr-only">Lessons</span></dt>
                            <dd><span className="font-semibold text-usted-charcoal">{lessons}</span> {lessons === 1 ? "lesson" : "lessons"}</dd>
                          </div>
                        </dl>
                        <p
                          className={`mt-4 flex items-start gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                            step.tone === "amber"
                              ? "bg-amber-50 text-amber-900"
                              : step.tone === "green"
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-stone-100 text-stone-700"
                          }`}
                        >
                          <Icon
                            name={step.tone === "green" ? "check" : "sparkles"}
                            className="mt-px h-3.5 w-3.5"
                          />
                          {step.text}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 border-t border-stone-100 p-4">
                        <Link href={`/lecturer/courses/${course.id}`} className={buttonStyles.primary}>
                          <Icon name="pencil" className="h-4 w-4" />
                          Edit
                        </Link>
                        <Link href={`/lecturer/courses/${course.id}/students`} className={buttonStyles.secondary}>
                          <Icon name="users" className="h-4 w-4" />
                          Students
                        </Link>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Card aria-labelledby="recent-messages-heading" className="xl:sticky xl:top-10">
          <CardHeader
            id="recent-messages-heading"
            title="Recent messages"
            action={
              <Link href="/lecturer/messages" className={`${buttonStyles.ghost} -my-2`}>
                Open inbox
              </Link>
            }
          />
          {recent.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-stone-600">
              No messages yet. Students can message you from any course
              they&apos;re enrolled in.
            </p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {recent.map((conversation) => (
                <li key={conversation.conversation_id}>
                  <Link
                    href={`/lecturer/messages/${conversation.conversation_id}`}
                    className="flex gap-3 px-5 py-3 hover:bg-stone-50 focus-visible:bg-stone-50 focus-visible:outline-none"
                  >
                    <Avatar name={conversation.student_name} seed={conversation.student_id} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate text-sm ${conversation.unread_count > 0 ? "font-bold" : "font-semibold"} text-usted-charcoal`}>
                          {conversation.student_name}
                        </span>
                        <span className="shrink-0 text-xs text-stone-500" suppressHydrationWarning>
                          {inboxTime(conversation.last_message_at, now)}
                        </span>
                      </span>
                      <span className="block truncate text-xs text-stone-500">
                        {conversation.last_message ?? "No messages yet"}
                      </span>
                    </span>
                    {conversation.unread_count > 0 && (
                      <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-usted-burgundy">
                        <span className="sr-only">Unread</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function LecturerPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading your teaching dashboard" />}>
      <LecturerDashboard />
    </Suspense>
  );
}
