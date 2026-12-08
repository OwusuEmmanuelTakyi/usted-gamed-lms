"use client";

import { useActionState } from "react";
import {
  markLessonComplete,
  markLessonIncomplete,
} from "@/app/courses/actions";

type LessonProgressFormProps = {
  courseId: string;
  lessonId: string;
  completed: boolean;
};

export default function LessonProgressForm({
  courseId,
  lessonId,
  completed,
}: LessonProgressFormProps) {
  const action = completed ? markLessonIncomplete : markLessonComplete;
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <div>
      <form action={formAction}>
        <input type="hidden" name="courseId" value={courseId} />
        <input type="hidden" name="lessonId" value={lessonId} />
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending
            ? "Saving..."
            : completed
              ? "Mark as not done"
              : "Mark as complete"}
        </button>
      </form>
      {state?.error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="mt-3 text-sm text-green-700">
          {state.success}
        </p>
      )}
    </div>
  );
}
