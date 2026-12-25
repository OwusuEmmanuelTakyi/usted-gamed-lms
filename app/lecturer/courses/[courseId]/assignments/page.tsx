import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import {
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  PageSkeleton,
  StatusPill,
} from "@/src/components/ui/ui";
import {
  ASSIGNMENT_COLUMNS,
  dueStatus,
  formatDueDate,
  type Assignment,
} from "@/src/lib/assignments";
import { requireRole } from "@/src/lib/auth";
import { requestTimestamp } from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";
import { AssignmentForm } from "./assignment-forms";

export const metadata: Metadata = { title: "Assignments" };

type PageProps = { params: Promise<{ courseId: string }> };

async function AssignmentsContent({ params }: PageProps) {
  const { courseId } = await params;
  const user = await requireRole(["lecturer", "admin"]);
  const now = requestTimestamp();
  const supabase = await createClient();

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, title, lecturer_id")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Could not load this course. Please try again.");
  }
  if (!course || (user.role !== "admin" && course.lecturer_id !== user.userId)) {
    notFound();
  }

  const [{ data: assignmentRows, error }, { count: studentCount }] = await Promise.all([
    supabase
      .from("course_assignments")
      .select(ASSIGNMENT_COLUMNS)
      .eq("course_id", courseId)
      .order("due_at", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("enrollments")
      .select("id", { count: "exact", head: true })
      .eq("course_id", courseId),
  ]);

  if (error) {
    throw new Error(`Could not load assignments: ${error.message}`);
  }
  const assignments = (assignmentRows ?? []) as Assignment[];

  const counts = new Map<string, { submitted: number; toGrade: number }>();
  if (assignments.length > 0) {
    const { data: subs, error: subsError } = await supabase
      .from("course_assignment_submissions")
      .select("assignment_id, graded_at")
      .in(
        "assignment_id",
        assignments.map((assignment) => assignment.id),
      );
    if (subsError) {
      throw new Error("Could not load submissions. Please try again.");
    }
    for (const sub of subs) {
      const entry = counts.get(sub.assignment_id) ?? { submitted: 0, toGrade: 0 };
      entry.submitted += 1;
      if (!sub.graded_at) {
        entry.toGrade += 1;
      }
      counts.set(sub.assignment_id, entry);
    }
  }

  const students = studentCount ?? 0;
  const waiting = [...counts.values()].reduce((sum, entry) => sum + entry.toGrade, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assignments"
        title={course.title}
        back={{ href: `/lecturer/courses/${courseId}`, label: "Course editor" }}
        description={
          waiting > 0
            ? `${waiting} ${waiting === 1 ? "submission is" : "submissions are"} waiting to be graded.`
            : "Set work for your students, collect it here and grade it."
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card aria-labelledby="assignment-list-heading">
          <CardHeader
            id="assignment-list-heading"
            title="All assignments"
            description={`${assignments.length} in this course · ${students} ${students === 1 ? "student" : "students"} enrolled`}
          />
          {assignments.length === 0 ? (
            <EmptyState
              icon="clipboard"
              title="No assignments yet"
              description="Create your first one with the form. You can keep it as a draft until it's ready."
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {assignments.map((assignment) => {
                const due = dueStatus(assignment.due_at, now);
                const entry = counts.get(assignment.id) ?? { submitted: 0, toGrade: 0 };
                return (
                  <li key={assignment.id}>
                    <Link
                      href={`/lecturer/courses/${courseId}/assignments/${assignment.id}`}
                      className="flex items-center gap-4 px-5 py-4 motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-usted-burgundy sm:px-6"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-usted-burgundy/10 text-usted-burgundy">
                        <Icon name="clipboard" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-usted-charcoal wrap-break-word">
                          {assignment.title}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                          {assignment.is_published ? (
                            <StatusPill tone="green">Published</StatusPill>
                          ) : (
                            <StatusPill tone="stone">Draft</StatusPill>
                          )}
                          <span>
                            {assignment.due_at
                              ? `Due ${formatDueDate(assignment.due_at)}`
                              : "No deadline"}
                          </span>
                          {assignment.is_published && assignment.due_at && (
                            <span className="text-stone-500">· {due.label}</span>
                          )}
                        </span>
                      </span>
                      <span className="hidden text-right text-sm sm:block">
                        <span className="block font-semibold tabular-nums text-usted-charcoal">
                          {entry.submitted}/{students}
                        </span>
                        <span className="text-xs text-stone-500">handed in</span>
                      </span>
                      {entry.toGrade > 0 && (
                        <span className="rounded-full bg-usted-gold/30 px-2.5 py-1 text-xs font-bold text-[#5c4600]">
                          {entry.toGrade} to grade
                        </span>
                      )}
                      <Icon name="chevronRight" className="h-4 w-4 text-stone-400" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card aria-labelledby="new-assignment-heading" className="lg:sticky lg:top-6">
          <CardHeader
            id="new-assignment-heading"
            title="New assignment"
            description="Students hand in text, a file, or both."
          />
          <div className="p-5 sm:p-6">
            <AssignmentForm courseId={courseId} />
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function LecturerAssignmentsPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading assignments" />}>
      <AssignmentsContent params={params} />
    </Suspense>
  );
}
