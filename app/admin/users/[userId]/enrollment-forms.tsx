"use client";

import { useActionState } from "react";
import { enrollStudent, unenrollStudent } from "@/app/admin/actions";
import { Icon } from "@/src/components/ui/icons";
import {
  buttonStyles,
  FormMessage,
  inputStyles,
} from "@/src/components/ui/ui";

type CourseOption = {
  id: string;
  title: string;
  is_published: boolean;
};

export function EnrollForm({
  studentId,
  courses,
}: {
  studentId: string;
  courses: CourseOption[];
}) {
  const [state, formAction, pending] = useActionState(enrollStudent, null);

  if (courses.length === 0) {
    return (
      <p className="mt-3 text-sm text-stone-600">
        No other published courses to enrol this student in.
      </p>
    );
  }

  return (
    <form
      action={formAction}
      aria-busy={pending}
      className="mt-4 flex flex-col gap-2 rounded-xl border border-dashed border-usted-burgundy/25 bg-usted-cream/60 p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <input type="hidden" name="studentId" value={studentId} />
      <div className="min-w-0 flex-1">
        <label
          htmlFor="enroll-course"
          className="mb-1 block text-sm font-semibold text-usted-charcoal"
        >
          Enrol in a course
        </label>
        <select
          id="enroll-course"
          name="courseId"
          required
          defaultValue=""
          disabled={pending}
          className={inputStyles}
        >
          <option value="" disabled>
            Choose a course
          </option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className={buttonStyles.primary}
      >
        <Icon name="graduation" className="h-4 w-4" />
        {pending ? "Enrolling…" : "Enrol"}
      </button>
      <div className="basis-full empty:hidden">
        <FormMessage error={state?.error} success={state?.success} />
      </div>
    </form>
  );
}

export function UnenrollButton({
  studentId,
  courseId,
  courseTitle,
}: {
  studentId: string;
  courseId: string;
  courseTitle: string;
}) {
  const [state, formAction, pending] = useActionState(unenrollStudent, null);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Remove this student from "${courseTitle}"? Their completed lessons and XP are kept.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="courseId" value={courseId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove from ${courseTitle}`}
        className={`${buttonStyles.danger} min-h-9`}
      >
        {pending ? "Removing..." : "Remove"}
      </button>
      {state?.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
