import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import {
  Avatar,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  PageSkeleton,
  StatCard,
  StatusPill,
} from "@/src/components/ui/ui";
import {
  ASSIGNMENT_COLUMNS,
  SUBMISSION_BUCKET,
  SUBMISSION_COLUMNS,
  dueStatus,
  formatDueDate,
  formatFileSize,
  submissionState,
  type Assignment,
  type Submission,
} from "@/src/lib/assignments";
import { requireRole } from "@/src/lib/auth";
import { requestTimestamp } from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";
import {
  AssignmentForm,
  DeleteAssignmentButton,
  GradeForm,
  PublishAssignmentButton,
} from "../assignment-forms";

export const metadata: Metadata = { title: "Assignment" };

type PageProps = { params: Promise<{ courseId: string; assignmentId: string }> };

type Student = {
  student_id: string;
  full_name: string;
  student_number: string | null;
  email: string | null;
};

const UUID = /^[0-9a-f-]{36}$/i;

async function AssignmentContent({ params }: PageProps) {
  const { courseId, assignmentId } = await params;
  if (!UUID.test(assignmentId)) {
    notFound();
  }
  await requireRole(["lecturer", "admin"]);
  const now = requestTimestamp();
  const supabase = await createClient();

  const [{ data: assignmentRow, error }, { data: course }] = await Promise.all([
    supabase
      .from("course_assignments")
      .select(ASSIGNMENT_COLUMNS)
      .eq("id", assignmentId)
      .eq("course_id", courseId)
      .maybeSingle(),
    supabase.from("courses").select("title").eq("id", courseId).maybeSingle(),
  ]);

  if (error) {
    throw new Error("Could not load this assignment. Please try again.");
  }
  if (!assignmentRow || !course) {
    notFound();
  }
  const assignment = assignmentRow as Assignment;

  const [{ data: studentRows, error: studentsError }, { data: subRows, error: subsError }] =
    await Promise.all([
      supabase.rpc("get_course_students", { p_course_id: courseId }),
      supabase
        .from("course_assignment_submissions")
        .select(SUBMISSION_COLUMNS)
        .eq("assignment_id", assignmentId)
        .order("submitted_at", { ascending: true }),
    ]);

  if (studentsError?.message.includes("Not allowed")) {
    notFound();
  }
  if (studentsError || subsError) {
    throw new Error("Could not load submissions. Please try again.");
  }

  const students = (studentRows ?? []) as Student[];
  const submissions = (subRows ?? []) as Submission[];
  const studentById = new Map(students.map((student) => [student.student_id, student]));

  // Short-lived download links for attached files.
  const fileUrls = new Map<string, string>();
  const paths = submissions
    .map((submission) => submission.file_path)
    .filter((path): path is string => path !== null);
  if (paths.length > 0) {
    const { data: signed } = await supabase.storage
      .from(SUBMISSION_BUCKET)
      .createSignedUrls(paths, 60 * 60, { download: true });
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) {
        fileUrls.set(item.path, item.signedUrl);
      }
    }
  }

  const toGrade = submissions.filter((submission) => !submission.graded_at);
  const graded = submissions.filter((submission) => submission.graded_at);
  const submittedIds = new Set(submissions.map((submission) => submission.student_id));
  const missing = students.filter((student) => !submittedIds.has(student.student_id));
  const lateCount = submissions.filter(
    (submission) => submissionState(assignment, submission) === "late",
  ).length;
  const gradedScores = graded
    .map((submission) => submission.grade)
    .filter((grade): grade is number => grade !== null);
  const average =
    gradedScores.length === 0
      ? null
      : Math.round(
          (gradedScores.reduce((sum, grade) => sum + grade, 0) /
            gradedScores.length /
            assignment.max_points) *
            100,
        );
  const due = dueStatus(assignment.due_at, now);

  function renderSubmission(submission: Submission) {
    const student = studentById.get(submission.student_id);
    const name = student?.full_name || "Former student";
    const late = assignment.due_at && Date.parse(submission.submitted_at) > Date.parse(assignment.due_at);
    const fileUrl = submission.file_path ? fileUrls.get(submission.file_path) : undefined;

    return (
      <li key={submission.id} className="px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-start gap-3">
          <Avatar name={name} seed={submission.student_id} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-usted-charcoal">{name}</p>
            <p className="text-xs text-stone-500">
              {[student?.student_number, student?.email].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
            {late && <StatusPill tone="amber">Late</StatusPill>}
            {submission.graded_at && (
              <StatusPill tone="green">
                {submission.grade}/{assignment.max_points}
              </StatusPill>
            )}
            <time dateTime={submission.submitted_at}>
              Handed in {formatDueDate(submission.submitted_at)}
            </time>
          </div>
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="space-y-3">
            {submission.body && (
              <div className="max-h-80 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm leading-6 whitespace-pre-wrap wrap-break-word text-usted-charcoal">
                {submission.body}
              </div>
            )}
            {submission.file_path && (
              fileUrl ? (
                <a
                  href={fileUrl}
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-usted-burgundy hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                >
                  <Icon name="file" className="h-5 w-5" />
                  <span className="min-w-0 flex-1 truncate">
                    {submission.file_name ?? "Attached file"}
                  </span>
                  <span className="text-xs font-normal text-stone-500">
                    {formatFileSize(submission.file_size)}
                  </span>
                  <Icon name="download" className="h-4 w-4" />
                </a>
              ) : (
                <p className="text-sm text-stone-600">
                  The attached file could not be found.
                </p>
              )
            )}
          </div>
          <GradeForm
            courseId={courseId}
            assignmentId={assignmentId}
            submissionId={submission.id}
            maxPoints={assignment.max_points}
            grade={submission.grade}
            feedback={submission.feedback}
          />
        </div>
      </li>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={course.title}
        title={assignment.title}
        back={{ href: `/lecturer/courses/${courseId}/assignments`, label: "All assignments" }}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {assignment.is_published ? (
              <StatusPill tone="green">Published</StatusPill>
            ) : (
              <StatusPill tone="stone">Draft · students can&apos;t see it</StatusPill>
            )}
            <span>
              {assignment.due_at ? `Due ${formatDueDate(assignment.due_at)}` : "No deadline"}
              {assignment.due_at && ` · ${due.label}`}
            </span>
            <span>Out of {assignment.max_points}</span>
          </span>
        }
        actions={
          <PublishAssignmentButton
            courseId={courseId}
            assignmentId={assignmentId}
            published={assignment.is_published}
          />
        }
      />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Handed in"
          value={`${submissions.length}/${students.length}`}
          icon="upload"
          hint={lateCount > 0 ? `${lateCount} late` : undefined}
        />
        <StatCard label="To grade" value={toGrade.length} icon="clipboard" tone="gold" />
        <StatCard label="Graded" value={graded.length} icon="check" tone="green" />
        <StatCard
          label="Average grade"
          value={average === null ? "—" : `${average}%`}
          icon="activity"
          tone="stone"
        />
      </dl>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card aria-labelledby="to-grade-heading">
            <CardHeader
              id="to-grade-heading"
              title="Waiting to be graded"
              description="Oldest first. The student is notified when you save a grade."
            />
            {toGrade.length === 0 ? (
              <EmptyState
                icon="check"
                title={submissions.length === 0 ? "Nothing handed in yet" : "All caught up"}
                description={
                  submissions.length === 0
                    ? assignment.is_published
                      ? "Submissions will appear here as students hand in their work."
                      : "Publish the assignment so students can see it and hand in work."
                    : "Every submission has a grade."
                }
              />
            ) : (
              <ul className="divide-y divide-stone-100">{toGrade.map(renderSubmission)}</ul>
            )}
          </Card>

          {graded.length > 0 && (
            <Card aria-labelledby="graded-heading">
              <details>
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <span id="graded-heading" className="font-bold text-usted-charcoal">
                    Graded ({graded.length})
                  </span>
                  <span className="text-sm font-semibold text-usted-burgundy">Show</span>
                </summary>
                <ul className="divide-y divide-stone-100 border-t border-stone-100">
                  {graded.map(renderSubmission)}
                </ul>
              </details>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card aria-labelledby="missing-heading">
            <CardHeader
              id="missing-heading"
              title="Not handed in"
              description={
                missing.length === 0
                  ? "Everyone has handed in."
                  : `${missing.length} ${missing.length === 1 ? "student" : "students"}`
              }
            />
            {missing.length > 0 && (
              <ul className="max-h-96 divide-y divide-stone-100 overflow-y-auto">
                {missing.map((student) => (
                  <li key={student.student_id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={student.full_name} seed={student.student_id} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-usted-charcoal">
                        {student.full_name}
                      </span>
                      {student.student_number && (
                        <span className="block text-xs text-stone-500">
                          {student.student_number}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card aria-labelledby="edit-heading">
            <details>
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
                <span id="edit-heading" className="flex items-center gap-2 font-bold text-usted-charcoal">
                  <Icon name="pencil" className="h-4 w-4" />
                  Edit details
                </span>
                <Icon name="chevronRight" className="h-4 w-4 text-stone-400" />
              </summary>
              <div className="border-t border-stone-100 p-5">
                <AssignmentForm courseId={courseId} assignment={assignment} />
              </div>
            </details>
          </Card>

          {assignment.instructions && (
            <Card aria-labelledby="instructions-heading" className="p-5">
              <h2 id="instructions-heading" className="font-bold text-usted-charcoal">
                Instructions
              </h2>
              <p className="mt-2 text-sm leading-6 whitespace-pre-wrap wrap-break-word text-stone-700">
                {assignment.instructions}
              </p>
            </Card>
          )}

          <Card className="p-5" aria-label="Danger zone">
            <DeleteAssignmentButton
              courseId={courseId}
              assignmentId={assignmentId}
              submissionCount={submissions.length}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function LecturerAssignmentPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading assignment" />}>
      <AssignmentContent params={params} />
    </Suspense>
  );
}
