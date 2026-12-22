import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import StartChatButton from "@/src/components/chat/StartChatButton";
import { Icon } from "@/src/components/ui/icons";
import {
  Avatar,
  buttonStyles,
  Card,
  PageHeader,
  PageSkeleton,
  StatCard,
} from "@/src/components/ui/ui";
import { requireRole } from "@/src/lib/auth";
import { requestTimestamp } from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";
import RosterTable, { type RosterStudent } from "./roster-table";

export const metadata: Metadata = { title: "Students" };

type StudentsPageProps = {
  params: Promise<{ courseId: string }>;
};

const DAY_MS = 86_400_000;

async function StudentsContent({ params }: StudentsPageProps) {
  const { courseId } = await params;
  const user = await requireRole(["lecturer", "admin"]);
  const now = requestTimestamp();
  const supabase = await createClient();

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("title, lecturer_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Could not load this course. Please try again.");
  }
  if (!course) {
    notFound();
  }

  const { data, error: studentsError } = await supabase.rpc("get_course_students", {
    p_course_id: courseId,
  });

  if (studentsError) {
    if (studentsError.message.includes("Not allowed")) {
      notFound();
    }
    throw new Error(`Could not load students: ${studentsError.message}`);
  }

  const students = (data ?? []) as RosterStudent[];
  const canMessage = course.lecturer_id === user.userId;
  const weekAgo = now - 7 * DAY_MS;

  const withLessons = students.filter((student) => student.total_lessons > 0);
  const averageCompletion =
    withLessons.length === 0
      ? 0
      : Math.round(
          (withLessons.reduce(
            (sum, student) => sum + Math.min(student.lessons_done, student.total_lessons) / student.total_lessons,
            0,
          ) /
            withLessons.length) *
            100,
        );
  const quizScores = students
    .map((student) => student.avg_quiz_percent)
    .filter((score): score is number => score !== null);
  const averageQuiz =
    quizScores.length === 0
      ? null
      : Math.round(quizScores.reduce((sum, score) => sum + score, 0) / quizScores.length);
  const isRecent = (student: RosterStudent) =>
    student.last_active !== null && Date.parse(student.last_active) >= weekAgo;
  const activeThisWeek = students.filter(isRecent).length;
  const needsNudge = students.filter((student) => !isRecent(student)).slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Students"
        title={course.title}
        description="Everyone enrolled in this course, with their contact details and progress."
        back={{ href: `/lecturer/courses/${courseId}`, label: "Back to course editor" }}
        actions={
          <Link href="/lecturer/messages" className={buttonStyles.secondary}>
            <Icon name="message" className="h-4 w-4" />
            Messages
          </Link>
        }
      />

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Enrolled" value={students.length} icon="graduation" />
        <StatCard
          label="Average completion"
          value={`${averageCompletion}%`}
          icon="check"
          tone="green"
        />
        <StatCard
          label="Active this week"
          value={activeThisWeek}
          icon="activity"
          tone="gold"
          hint={students.length > 0 ? `${Math.round((activeThisWeek / students.length) * 100)}% of the class` : undefined}
        />
        <StatCard
          label="Average quiz score"
          value={averageQuiz === null ? "–" : `${averageQuiz}%`}
          icon="sparkles"
          tone="stone"
        />
      </dl>

      {needsNudge.length > 0 && (
        <section
          aria-labelledby="nudge-heading"
          className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5"
        >
          <h2 id="nudge-heading" className="flex items-center gap-2 font-bold text-amber-950">
            <Icon name="alert" className="h-5 w-5" />
            Might need a check-in
          </h2>
          <p className="mt-1 text-sm text-amber-900">
            Not active in the last 7 days. A quick message can help them get going again.
          </p>
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {needsNudge.map((student) => (
              <li
                key={student.student_id}
                className="flex items-center gap-3 rounded-xl border border-amber-200/80 bg-white px-3 py-2.5"
              >
                <Avatar name={student.full_name} seed={student.student_id} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-usted-charcoal">
                    {student.full_name}
                  </span>
                  <span className="block text-xs text-stone-500">
                    {student.last_active ? "Inactive for over a week" : "Hasn't started yet"}
                  </span>
                </span>
                {canMessage && (
                  <StartChatButton
                    courseId={courseId}
                    studentId={student.student_id}
                    label="Nudge"
                    variant="ghost"
                    className="w-28 shrink-0"
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Card aria-labelledby="roster-heading" className="overflow-hidden">
        <div className="flex items-baseline justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <h2 id="roster-heading" className="font-bold text-usted-charcoal">
            Class list
          </h2>
          <span className="text-sm text-stone-500">
            {students.length} {students.length === 1 ? "student" : "students"}
          </span>
        </div>
        <RosterTable
          students={students}
          courseTitle={course.title}
          courseId={courseId}
          canMessage={canMessage}
          now={now}
        />
      </Card>
    </div>
  );
}

export default function StudentsPage({ params }: StudentsPageProps) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading students" />}>
      <StudentsContent params={params} />
    </Suspense>
  );
}
