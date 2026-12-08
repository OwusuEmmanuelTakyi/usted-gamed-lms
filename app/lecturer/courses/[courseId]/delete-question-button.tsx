"use client";

import { useActionState } from "react";
import { deleteQuizQuestion } from "@/app/lecturer/quiz-actions";

type DeleteQuestionButtonProps = {
  questionId: string;
  courseId: string;
};

export default function DeleteQuestionButton({
  questionId,
  courseId,
}: DeleteQuestionButtonProps) {
  const [state, formAction, pending] = useActionState(deleteQuizQuestion, null);

  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-10 cursor-pointer items-center text-sm font-medium text-red-700 underline">
        Delete
      </summary>
      <form action={formAction} className="mt-2 space-y-2">
        <input type="hidden" name="questionId" value={questionId} />
        <input type="hidden" name="courseId" value={courseId} />
        {state?.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state?.success && (
          <p role="status" className="text-sm text-green-700">
            {state.success}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Deleting..." : "Yes, delete"}
        </button>
      </form>
    </details>
  );
}
