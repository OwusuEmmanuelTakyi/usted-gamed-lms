"use client";

import { useActionState } from "react";
import { deleteCourse } from "@/app/lecturer/actions";

export default function DeleteCourseForm({
  courseId,
}: {
  courseId: string;
}) {
  const [state, formAction, pending] = useActionState(deleteCourse, null);

  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium text-red-700 underline">
        Delete
      </summary>
      <form action={formAction} className="mt-3 space-y-3">
        <input type="hidden" name="courseId" value={courseId} />
        <p className="text-sm text-red-800">
          This cannot be undone. The course content will also be deleted.
        </p>
        {state?.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Deleting..." : "Yes, delete"}
        </button>
      </form>
    </details>
  );
}
