"use client";

import { useActionState } from "react";
import { deleteQuizQuestion } from "@/app/lecturer/quiz-actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage } from "@/src/components/ui/ui";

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
    <details className="relative">
      <summary className={`${buttonStyles.danger} min-h-9 cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Icon name="trash" className="h-4 w-4" />
        Delete
      </summary>
      <form
        action={formAction}
        className="absolute left-0 z-20 mt-2 w-64 space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-lg"
      >
        <input type="hidden" name="questionId" value={questionId} />
        <input type="hidden" name="courseId" value={courseId} />
        <p className="text-sm font-medium text-usted-charcoal">
          Delete this question? This can&apos;t be undone.
        </p>
        <FormMessage error={state?.error} success={state?.success} />
        <button
          type="submit"
          disabled={pending}
          className={buttonStyles.dangerSolid}
        >
          {pending ? "Deleting…" : "Yes, delete"}
        </button>
      </form>
    </details>
  );
}
