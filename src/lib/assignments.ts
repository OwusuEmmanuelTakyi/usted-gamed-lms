// Shared assignment types and formatting. Ghana is on GMT all year, so a
// "datetime-local" value from a form is read as UTC.

export type Assignment = {
  id: string;
  course_id: string;
  title: string;
  instructions: string | null;
  due_at: string | null;
  max_points: number;
  allow_late: boolean;
  is_published: boolean;
  created_at: string;
};

export type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  body: string | null;
  file_path: string | null;
  file_name: string | null;
  file_size: number | null;
  submitted_at: string;
  grade: number | null;
  feedback: string | null;
  graded_at: string | null;
};

export const ASSIGNMENT_COLUMNS =
  "id, course_id, title, instructions, due_at, max_points, allow_late, is_published, created_at";

export const SUBMISSION_COLUMNS =
  "id, assignment_id, student_id, body, file_path, file_name, file_size, submitted_at, grade, feedback, graded_at";

export const SUBMISSION_BUCKET = "course-assignment-files";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_FILE_TYPES =
  ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.zip";
export const ACCEPTED_FILE_LABEL = "PDF, Word, PowerPoint, Excel, text, image or zip";

const dueFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Accra",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDueDate(value: string): string {
  return dueFormat.format(new Date(value));
}

export type DueTone = "green" | "stone" | "amber" | "red";

// A short, human label for how close a deadline is.
export function dueStatus(
  dueAt: string | null,
  now: number,
): { label: string; tone: DueTone } {
  if (!dueAt) {
    return { label: "No deadline", tone: "stone" };
  }
  const diff = Date.parse(dueAt) - now;
  if (diff < 0) {
    return { label: "Deadline passed", tone: "red" };
  }
  const hours = diff / 3_600_000;
  if (hours < 24) {
    return { label: hours < 1 ? "Due within the hour" : `Due in ${Math.ceil(hours)}h`, tone: "amber" };
  }
  const days = Math.ceil(hours / 24);
  return { label: `Due in ${days} days`, tone: days <= 3 ? "amber" : "green" };
}

export type SubmissionState = "missing" | "submitted" | "late" | "graded";

export function submissionState(
  assignment: Pick<Assignment, "due_at">,
  submission: Pick<Submission, "submitted_at" | "graded_at"> | null | undefined,
): SubmissionState {
  if (!submission) {
    return "missing";
  }
  if (submission.graded_at) {
    return "graded";
  }
  if (assignment.due_at && Date.parse(submission.submitted_at) > Date.parse(assignment.due_at)) {
    return "late";
  }
  return "submitted";
}

// "2026-12-30T17:00" (Ghana time) <-> ISO string.
export function fromDateTimeLocal(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(`${value}:00Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toDateTimeLocal(value: string | null): string {
  return value ? new Date(value).toISOString().slice(0, 16) : "";
}

export function formatFileSize(bytes: number | null): string {
  if (bytes === null) {
    return "";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
