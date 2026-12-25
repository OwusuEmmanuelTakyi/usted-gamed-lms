"use client";

import { useActionState, useState } from "react";
import {
  createAssignment,
  deleteAssignment,
  gradeSubmission,
  setAssignmentPublished,
  updateAssignment,
} from "@/app/lecturer/assignment-actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage, inputStyles } from "@/src/components/ui/ui";
import { toDateTimeLocal, type Assignment } from "@/src/lib/assignments";

const labelClass = "mb-1.5 block text-sm font-medium text-stone-700";
const hintClass = "mt-1 text-xs text-stone-500";

export function AssignmentForm({
  courseId,
  assignment,
}: {
  courseId: string;
  assignment?: Assignment;
}) {
  const editing = Boolean(assignment);
  const [state, formAction, pending] = useActionState(
    editing ? updateAssignment : createAssignment,
    null,
  );
  const [instructions, setInstructions] = useState(assignment?.instructions ?? "");
  const prefix = assignment ? `edit-${assignment.id}` : "new-assignment";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="courseId" value={courseId} />
      {assignment && <input type="hidden" name="assignmentId" value={assignment.id} />}

      <div>
        <label htmlFor={`${prefix}-title`} className={labelClass}>
          Title
        </label>
        <input
          id={`${prefix}-title`}
          name="title"
          required
          minLength={3}
          maxLength={200}
          defaultValue={assignment?.title}
          placeholder="e.g. Essay: The role of AI in Ghanaian classrooms"
          className={inputStyles}
        />
      </div>

      <div>
        <label htmlFor={`${prefix}-instructions`} className={labelClass}>
          Instructions
        </label>
        <textarea
          id={`${prefix}-instructions`}
          name="instructions"
          rows={6}
          maxLength={10000}
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          placeholder="What should students do, how long should it be, and how will you mark it?"
          aria-describedby={`${prefix}-instructions-count`}
          className={inputStyles}
        />
        <p id={`${prefix}-instructions-count`} className={`${hintClass} text-right tabular-nums`}>
          {instructions.length.toLocaleString()} / 10,000
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${prefix}-due`} className={labelClass}>
            Due date <span className="font-normal text-stone-500">(Ghana time, optional)</span>
          </label>
          <input
            id={`${prefix}-due`}
            name="dueAt"
            type="datetime-local"
            defaultValue={toDateTimeLocal(assignment?.due_at ?? null)}
            className={inputStyles}
          />
        </div>
        <div>
          <label htmlFor={`${prefix}-points`} className={labelClass}>
            Marked out of
          </label>
          <input
            id={`${prefix}-points`}
            name="maxPoints"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            required
            defaultValue={assignment?.max_points ?? 100}
            className={inputStyles}
          />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="sr-only">Options</legend>
        <label className="flex min-h-11 items-start gap-3 rounded-xl border border-stone-200 px-3 py-2.5 text-sm has-checked:border-usted-burgundy/40 has-checked:bg-usted-burgundy/3">
          <input
            type="checkbox"
            name="allowLate"
            defaultChecked={assignment?.allow_late ?? true}
            className="mt-0.5 h-4 w-4 accent-usted-burgundy"
          />
          <span>
            <span className="font-semibold text-usted-charcoal">Accept late work</span>
            <span className="block text-stone-600">
              Late submissions are marked as late, and don&apos;t earn the on-time XP bonus.
            </span>
          </span>
        </label>
        {!editing && (
          <label className="flex min-h-11 items-start gap-3 rounded-xl border border-stone-200 px-3 py-2.5 text-sm has-checked:border-usted-burgundy/40 has-checked:bg-usted-burgundy/3">
            <input
              type="checkbox"
              name="publish"
              className="mt-0.5 h-4 w-4 accent-usted-burgundy"
            />
            <span>
              <span className="font-semibold text-usted-charcoal">Publish now</span>
              <span className="block text-stone-600">
                Enrolled students see it straight away and get a notification. Leave
                unticked to save as a draft.
              </span>
            </span>
          </label>
        )}
      </fieldset>

      <FormMessage error={state?.error} success={state?.success} />
      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        <Icon name={editing ? "check" : "plus"} className="h-4 w-4" />
        {pending ? "Saving…" : editing ? "Save changes" : "Create assignment"}
      </button>
    </form>
  );
}

export function PublishAssignmentButton({
  courseId,
  assignmentId,
  published,
}: {
  courseId: string;
  assignmentId: string;
  published: boolean;
}) {
  const [state, formAction, pending] = useActionState(setAssignmentPublished, null);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          published &&
          !window.confirm("Hide this assignment from students? Work already handed in is kept.")
        ) {
          event.preventDefault();
        }
      }}
      className="space-y-2"
    >
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <input type="hidden" name="publish" value={published ? "false" : "true"} />
      <button
        type="submit"
        disabled={pending}
        className={published ? buttonStyles.secondary : buttonStyles.primary}
      >
        <Icon name={published ? "eye" : "send"} className="h-4 w-4" />
        {pending ? "Saving…" : published ? "Unpublish" : "Publish to students"}
      </button>
      <FormMessage error={state?.error} success={state?.success} />
    </form>
  );
}

export function DeleteAssignmentButton({
  courseId,
  assignmentId,
  submissionCount,
}: {
  courseId: string;
  assignmentId: string;
  submissionCount: number;
}) {
  const [state, formAction, pending] = useActionState(deleteAssignment, null);

  return (
    <details className="group">
      <summary className={`${buttonStyles.danger} cursor-pointer list-none`}>
        <Icon name="trash" className="h-4 w-4" />
        Delete assignment
      </summary>
      <form
        action={formAction}
        className="mt-3 space-y-3 rounded-xl border border-red-200 bg-red-50 p-4"
      >
        <input type="hidden" name="courseId" value={courseId} />
        <input type="hidden" name="assignmentId" value={assignmentId} />
        <p className="text-sm text-red-900">
          This permanently deletes the assignment
          {submissionCount > 0
            ? ` and ${submissionCount} ${submissionCount === 1 ? "submission" : "submissions"} with their grades`
            : ""}
          . This can&apos;t be undone.
        </p>
        <FormMessage error={state?.error} />
        <button type="submit" disabled={pending} className={buttonStyles.dangerSolid}>
          {pending ? "Deleting…" : "Yes, delete it"}
        </button>
      </form>
    </details>
  );
}

export function GradeForm({
  courseId,
  assignmentId,
  submissionId,
  maxPoints,
  grade,
  feedback,
}: {
  courseId: string;
  assignmentId: string;
  submissionId: string;
  maxPoints: number;
  grade: number | null;
  feedback: string | null;
}) {
  const [state, formAction, pending] = useActionState(gradeSubmission, null);
  const prefix = `grade-${submissionId}`;

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="courseId" value={courseId} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <input type="hidden" name="submissionId" value={submissionId} />
      <div className="flex items-end gap-2">
        <div className="w-32">
          <label htmlFor={`${prefix}-grade`} className={labelClass}>
            Grade
          </label>
          <input
            id={`${prefix}-grade`}
            name="grade"
            type="number"
            inputMode="numeric"
            min={0}
            max={maxPoints}
            step={1}
            required
            defaultValue={grade ?? undefined}
            className={inputStyles}
          />
        </div>
        <p className="pb-3 text-sm font-semibold text-stone-600">/ {maxPoints}</p>
      </div>
      <div>
        <label htmlFor={`${prefix}-feedback`} className={labelClass}>
          Feedback <span className="font-normal text-stone-500">(optional)</span>
        </label>
        <textarea
          id={`${prefix}-feedback`}
          name="feedback"
          rows={3}
          maxLength={5000}
          defaultValue={feedback ?? ""}
          placeholder="What went well, and what to improve next time"
          className={inputStyles}
        />
      </div>
      <FormMessage error={state?.error} success={state?.success} />
      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        <Icon name="check" className="h-4 w-4" />
        {pending ? "Saving…" : grade === null ? "Save grade" : "Update grade"}
      </button>
    </form>
  );
}
