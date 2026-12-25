import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import StudentNav from "@/src/components/StudentNav";
import StartChatButton from "@/src/components/chat/StartChatButton";
import { Icon } from "@/src/components/ui/icons";
import { StatusPill } from "@/src/components/ui/ui";
import {
  ASSIGNMENT_COLUMNS,
  dueStatus,
  formatDueDate,
  submissionState,
  type Assignment,
} from "@/src/lib/assignments";
import { requestTimestamp } from "@/src/lib/chat";
import { EnrollForm } from "../course-controls";

type CoursePageProps = {
  params: Promise<{ courseId: string }>;
};

async function CourseContent({ params }: CoursePageProps) {
  const { courseId } = await params;
  const user = await requireRole(["student"]);
  const supabase = await createClient();

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, title, description")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Could not load this course. Please try again.");
  }
  if (!course) {
    notFound();
  }

  const { data: modules, error: modulesError } = await supabase
    .from("modules")
    .select("id, title, position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });

  if (modulesError) {
    throw new Error("Could not load the course outline. Please try again.");
  }

  let lessons: {
    id: string;
    module_id: string;
    title: string;
    position: number;
  }[] = [];
  const moduleIds = modules.map((module) => module.id);

  if (moduleIds.length > 0) {
    const { data: lessonRows, error: lessonsError } = await supabase
      .from("lessons")
      .select("id, module_id, title, position")
      .in("module_id", moduleIds)
      .order("position", { ascending: true });

    if (lessonsError) {
      throw new Error("Could not load the course lessons. Please try again.");
    }

    lessons = lessonRows;
  }

  const { data: enrollment, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("id")
    .eq("student_id", user.userId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (enrollmentError) {
    throw new Error("Could not check your enrolment. Please try again.");
  }

  const lessonsByModule = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const moduleLessons = lessonsByModule.get(lesson.module_id) ?? [];
    moduleLessons.push(lesson);
    lessonsByModule.set(lesson.module_id, moduleLessons);
  }

  const orderedLessons = modules.flatMap((module) =>
    (lessonsByModule.get(module.id) ?? []).sort(
      (first, second) => first.position - second.position,
    ),
  );

  const completedLessonIds = new Set<string>();
  if (enrollment && orderedLessons.length > 0) {
    const { data: progress, error: progressError } = await supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("student_id", user.userId)
      .in(
        "lesson_id",
        orderedLessons.map((lesson) => lesson.id),
      );

    if (progressError) {
      throw new Error("Could not load your lesson progress. Please try again.");
    }

    for (const item of progress) {
      completedLessonIds.add(item.lesson_id);
    }
  }

  let assignments: Assignment[] = [];
  const submissionByAssignment = new Map<
    string,
    { submitted_at: string; graded_at: string | null; grade: number | null }
  >();
  let certificateCode: string | null = null;

  if (enrollment) {
    const [{ data: assignmentRows }, { data: submissionRows }, { data: certificate }] =
      await Promise.all([
        supabase
          .from("course_assignments")
          .select(ASSIGNMENT_COLUMNS)
          .eq("course_id", courseId)
          .order("due_at", { ascending: true, nullsFirst: false }),
        supabase
          .from("course_assignment_submissions")
          .select("assignment_id, submitted_at, graded_at, grade")
          .eq("student_id", user.userId),
        supabase
          .from("course_certificates")
          .select("code")
          .eq("student_id", user.userId)
          .eq("course_id", courseId)
          .maybeSingle(),
      ]);
    // These features are optional: if the tables aren't there yet the
    // course page still works.
    assignments = (assignmentRows ?? []) as Assignment[];
    for (const row of submissionRows ?? []) {
      submissionByAssignment.set(row.assignment_id, row);
    }
    certificateCode = certificate?.code ?? null;
  }
  const now = requestTimestamp();

  const totalLessons = orderedLessons.length;
  const completedCount = completedLessonIds.size;
  const progressPercent =
    totalLessons === 0 ? 0 : Math.round((completedCount / totalLessons) * 100);
  const nextLesson = orderedLessons.find(
    (lesson) => !completedLessonIds.has(lesson.id),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/courses"
        className="inline-flex min-h-11 items-center font-medium text-usted-burgundy underline"
      >
        Back to catalog
      </Link>

      <header className="mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold text-gray-900">{course.title}</h1>
        {course.description && (
          <p className="mt-4 whitespace-pre-wrap leading-7 text-gray-600">
            {course.description}
          </p>
        )}
        {!enrollment && (
          <div className="mt-6">
            <EnrollForm courseId={courseId} />
          </div>
        )}
        {enrollment && (
          <div className="mt-6 space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-sm text-gray-700">
                <span>
                  {completedCount} of {totalLessons} lessons
                </span>
                <span>{progressPercent}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Course progress"
                aria-valuemin={0}
                aria-valuemax={totalLessons}
                aria-valuenow={completedCount}
                className="h-3 overflow-hidden rounded-full bg-gray-200"
              >
                <div
                  className="h-full rounded-full bg-green-600 motion-safe:transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              {nextLesson ? (
                <Link
                  href={`/courses/${courseId}/lessons/${nextLesson.id}`}
                  className="inline-flex min-h-12 items-center justify-center rounded-lg bg-usted-burgundy px-5 py-3 font-semibold text-white hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                >
                  Continue
                </Link>
              ) : (
                <p className="min-h-12 py-3 font-medium text-green-800">
                  {totalLessons === 0
                    ? "Lessons are coming soon."
                    : "You have completed every lesson!"}
                </p>
              )}
              <StartChatButton
                courseId={courseId}
                label="Message your lecturer"
                className="sm:w-60"
              />
            </div>
          </div>
        )}
      </header>

      {certificateCode && (
        <section
          aria-label="Your certificate"
          className="mt-6 flex flex-col gap-4 rounded-xl bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-5 text-white shadow-sm sm:flex-row sm:items-center sm:p-6"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-usted-gold text-usted-burgundy-deep">
            <Icon name="award" className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <h2 className="text-lg font-bold">You earned a certificate 🎓</h2>
            <p className="text-sm text-white/85">
              Download it as a PDF or share the link so anyone can check it&apos;s real.
            </p>
          </div>
          <Link
            href={`/certificates/${certificateCode}`}
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-usted-gold px-5 py-3 font-bold text-usted-charcoal hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            View certificate
          </Link>
        </section>
      )}

      {enrollment && assignments.length > 0 && (
        <section aria-labelledby="assignments-heading" className="mt-8">
          <h2 id="assignments-heading" className="mb-4 text-2xl font-bold text-gray-900">
            Assignments
          </h2>
          <ul className="space-y-3">
            {assignments.map((assignment) => {
              const submission = submissionByAssignment.get(assignment.id);
              const state = submissionState(assignment, submission);
              const due = dueStatus(assignment.due_at, now);
              return (
                <li key={assignment.id}>
                  <Link
                    href={`/courses/${courseId}/assignments/${assignment.id}`}
                    className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm motion-safe:transition-colors hover:border-usted-burgundy/40 hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-usted-burgundy/10 text-usted-burgundy">
                      <Icon name="clipboard" className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-gray-900 wrap-break-word">
                        {assignment.title}
                      </span>
                      <span className="mt-0.5 block text-sm text-gray-600">
                        {assignment.due_at
                          ? `Due ${formatDueDate(assignment.due_at)}`
                          : "No deadline"}
                      </span>
                    </span>
                    {state === "graded" ? (
                      <StatusPill tone="green">
                        {submission?.grade}/{assignment.max_points}
                      </StatusPill>
                    ) : state === "missing" ? (
                      <StatusPill tone={due.tone}>{due.label}</StatusPill>
                    ) : (
                      <StatusPill tone={state === "late" ? "amber" : "green"}>
                        {state === "late" ? "Late" : "Handed in"}
                      </StatusPill>
                    )}
                    <Icon name="chevronRight" className="h-4 w-4 text-gray-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-4 text-2xl font-bold text-gray-900">Course outline</h2>
        {modules.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-gray-600">
            Lessons are coming soon.
          </p>
        ) : (
          <ol className="space-y-4">
            {modules.map((module) => {
              const moduleLessons = lessonsByModule.get(module.id) ?? [];

              return (
                <li
                  key={module.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <h3 className="font-semibold text-gray-900">
                    Module {module.position}: {module.title}
                  </h3>
                  {moduleLessons.length === 0 ? (
                    <p className="mt-3 text-sm text-gray-600">
                      No lessons in this module yet.
                    </p>
                  ) : (
                    <ol className="mt-3 space-y-1">
                      {moduleLessons.map((lesson) => {
                        const completed = completedLessonIds.has(lesson.id);
                        return (
                          <li key={lesson.id}>
                            {enrollment ? (
                              <Link
                                href={`/courses/${courseId}/lessons/${lesson.id}`}
                                className="flex min-h-11 items-center justify-between gap-3 rounded-md px-2 py-2 text-usted-burgundy hover:bg-usted-cream hover:underline"
                              >
                                <span>{lesson.title}</span>
                                {completed && (
                                  <span
                                    aria-label="Completed"
                                    className="font-bold text-green-700"
                                  >
                                    ✓
                                  </span>
                                )}
                              </Link>
                            ) : (
                              <span className="flex min-h-11 items-center px-2 py-2 text-gray-700">
                                {lesson.title}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

export default function CoursePage({ params }: CoursePageProps) {
  return (
    <>
      <main className="min-h-screen bg-usted-cream px-4 py-8 pb-28 sm:py-12 sm:pb-28">
        <Suspense
          fallback={
            <p className="mx-auto max-w-4xl rounded-xl bg-white p-6 text-gray-600">
              Loading course...
            </p>
          }
        >
          <CourseContent params={params} />
        </Suspense>
      </main>
      <StudentNav active="courses" />
    </>
  );
}
