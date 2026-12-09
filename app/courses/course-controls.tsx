"use client";

import { useActionState } from "react";
import { enroll } from "@/app/courses/actions";

export function EnrollForm({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState(enroll, null);

  return (
    <div>
      <form action={formAction}>
        <input type="hidden" name="courseId" value={courseId} />
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-lg bg-usted-burgundy px-5 py-3 font-semibold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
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
