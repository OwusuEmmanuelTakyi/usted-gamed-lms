"use client";

import { useActionState } from "react";
import { enroll, leaveCourse } from "@/app/courses/actions";

export function EnrollForm({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState(enroll, null);

  return (
    <div>
      <form action={formAction}>
        <input type="hidden" name="courseId" value={courseId} />
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Enrolling..." : "Enrol in this course"}
        </button>
      </form>
      {state?.error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </div>
  );
}

export function LeaveCourseControl({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState(leaveCourse, null);

  return (
    <details className="text-sm">
      <summary className="min-h-11 cursor-pointer py-3 font-medium text-red-700 underline">
        Leave course
      </summary>
      <form action={formAction} className="mt-2 space-y-3">
        <input type="hidden" name="courseId" value={courseId} />
        <p className="text-gray-600">
          You will need to enrol again to access the lessons.
        </p>
        {state?.error && (
          <p role="alert" className="text-red-700">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Leaving..." : "Yes, leave"}
        </button>
      </form>
    </details>
  );
}
