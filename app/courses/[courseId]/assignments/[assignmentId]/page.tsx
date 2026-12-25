import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import StudentNav from "@/src/components/StudentNav";
import { Icon } from "@/src/components/ui/icons";
import { Card, PageHeader, PageSkeleton, StatusPill } from "@/src/components/ui/ui";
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
import SubmitForm from "./submit-form";

export const metadata: Metadata = { title: "Assignment" };

type PageProps = { params: Promise<{ courseId: string; assignmentId: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

async function AssignmentContent({ params }: PageProps) {
  const { courseId, assignmentId } = await params;
  if (!UUID.test(assignmentId)) {
    notFound();
  }
  const user = await requireRole(["student"]);
  const now = requestTimestamp();
  const supabase = await createClient();

  // Row Level Security only returns published work in courses you're in.
  const [{ data: assignmentRow, error }, { data: course }, { data: submissionRow }] =
    await Promise.all([
      supabase
        .from("course_assignments")
        .select(ASSIGNMENT_COLUMNS)
        .eq("id", assignmentId)
        .eq("course_id", courseId)
        .maybeSingle(),
      supabase.from("courses").select("title").eq("id", courseId).maybeSingle(),
      supabase
        .from("course_assignment_submissions")
        .select(SUBMISSION_COLUMNS)
        .eq("assignment_id", assignmentId)
        .eq("student_id", user.userId)
        .maybeSingle(),
    ]);

  if (error) {
    throw new Error("Could not load this assignment. Please try again.");
  }
  if (!assignmentRow || !course) {
    notFound();
  }

  const assignment = assignmentRow as Assignment;
  const submission = (submissionRow ?? null) as Submission | null;
  const state = submissionState(assignment, submission);
  const due = dueStatus(assignment.due_at, now);
  const closed =
    !assignment.allow_late && assignment.due_at !== null && Date.parse(assignment.due_at) < now;

  let fileUrl: string | null = null;
  if (submission?.file_path) {
    const { data } = await supabase.storage
      .from(SUBMISSION_BUCKET)
      .createSignedUrl(submission.file_path, 60 * 60, { download: true });
    fileUrl = data?.signedUrl ?? null;
  }

  const statusPill =
    state === "graded" ? (
      <StatusPill tone="green">Graded</StatusPill>
    ) : state === "late" ? (
      <StatusPill tone="amber">Handed in late</StatusPill>
    ) : state === "submitted" ? (
      <StatusPill tone="green">Handed in</StatusPill>
    ) : (
      <StatusPill tone={due.tone}>{due.label}</StatusPill>
    );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        back={{ href: `/courses/${courseId}`, label: course.title }}
        eyebrow="Assignment"
        title={assignment.title}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {statusPill}
            <span>
              {assignment.due_at ? `Due ${formatDueDate(assignment.due_at)}` : "No deadline"}
            </span>
            <span>Marked out of {assignment.max_points}</span>
          </span>
        }
      />

      {submission?.graded_at && (
        <Card
          aria-labelledby="grade-heading"
          className="overflow-hidden border-emerald-200"
        >
          <div className="flex items-center gap-4 bg-emerald-50 px-5 py-4 sm:px-6">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-lg font-extrabold tabular-nums text-emerald-800 shadow-sm">
              {Math.round(((submission.grade ?? 0) / assignment.max_points) * 100)}%
            </span>
            <div>
              <h2 id="grade-heading" className="font-bold text-emerald-900">
                Your grade: {submission.grade}/{assignment.max_points}
              </h2>
              <p className="text-sm text-emerald-800">
                Graded {formatDueDate(submission.graded_at)}
              </p>
            </div>
          </div>
          {submission.feedback && (
            <div className="px-5 py-4 sm:px-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
                Feedback from your lecturer
              </h3>
              <p className="mt-2 leading-7 whitespace-pre-wrap wrap-break-word text-usted-charcoal">
                {submission.feedback}
              </p>
            </div>
          )}
        </Card>
      )}

      <Card aria-labelledby="instructions-heading" className="p-5 sm:p-6">
        <h2 id="instructions-heading" className="font-bold text-usted-charcoal">
          Instructions
        </h2>
        <p className="mt-2 leading-7 whitespace-pre-wrap wrap-break-word text-stone-700">
          {assignment.instructions || "Your lecturer didn't add instructions. Message them if you're unsure what to do."}
        </p>
        {assignment.due_at && (
          <p className="mt-4 flex items-center gap-2 text-sm text-stone-600">
            <Icon name="clock" className="h-4 w-4" />
            {assignment.allow_late
              ? "Late work is accepted but marked as late. Hand in on time for +15 XP."
              : "Work can't be handed in after the deadline. Hand in on time for +15 XP."}
          </p>
        )}
      </Card>

      <Card aria-labelledby="submission-heading" className="p-5 sm:p-6">
        <h2 id="submission-heading" className="font-bold text-usted-charcoal">
          {submission ? "Your submission" : "Hand in your work"}
        </h2>
        {submission && (
          <p className="mt-1 text-sm text-stone-600">
            Handed in {formatDueDate(submission.submitted_at)}
            {!submission.graded_at && " · You can change it until it's graded."}
          </p>
        )}

        <div className="mt-5">
          {submission?.graded_at ? (
            <div className="space-y-3">
              {submission.body && (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm leading-6 whitespace-pre-wrap wrap-break-word">
                  {submission.body}
                </div>
              )}
              {submission.file_path && fileUrl && (
                <a
                  href={fileUrl}
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-usted-burgundy hover:bg-usted-cream"
                >
                  <Icon name="file" className="h-5 w-5" />
                  <span className="min-w-0 flex-1 truncate">{submission.file_name}</span>
                  <span className="text-xs font-normal text-stone-500">
                    {formatFileSize(submission.file_size)}
                  </span>
                </a>
              )}
            </div>
          ) : closed && !submission ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              The deadline has passed, so this assignment no longer accepts work. Message
              your lecturer if you have a good reason for being late.
            </p>
          ) : closed ? (
            <p className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700">
              The deadline has passed. Your submission is with your lecturer for grading.
            </p>
          ) : (
            <>
              {submission?.file_path && fileUrl && (
                <a
                  href={fileUrl}
                  className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-usted-burgundy underline underline-offset-4"
                >
                  <Icon name="download" className="h-4 w-4" />
                  Download what you handed in
                </a>
              )}
              <SubmitForm
                courseId={courseId}
                assignmentId={assignmentId}
                userId={user.userId}
                existing={
                  submission
                    ? {
                        body: submission.body,
                        filePath: submission.file_path,
                        fileName: submission.file_name,
                        fileSize: submission.file_size,
                      }
                    : null
                }
              />
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function StudentAssignmentPage({ params }: PageProps) {
  return (
    <>
      <main className="min-h-screen bg-usted-cream px-4 py-6 pb-28 sm:py-10 sm:pb-28">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl">
              <PageSkeleton label="Loading assignment" />
            </div>
          }
        >
          <AssignmentContent params={params} />
        </Suspense>
      </main>
      <StudentNav active="courses" />
    </>
  );
}
