"use client";

import { useActionState, useEffect, useRef } from "react";
import { addQuizQuestion } from "@/app/lecturer/quiz-actions";

type AddQuestionFormProps = {
  lessonId: string;
  courseId: string;
};

const answerOptions = ["A", "B", "C", "D"] as const;

export default function AddQuestionForm({
  lessonId,
  courseId,
}: AddQuestionFormProps) {
  const [state, formAction, pending] = useActionState(addQuizQuestion, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="mt-4 space-y-4 rounded-lg border border-gray-200 bg-white p-4"
    >
      <input type="hidden" name="lessonId" value={lessonId} />
      <input type="hidden" name="courseId" value={courseId} />

      <div>
        <label
          htmlFor={`quiz-prompt-${lessonId}`}
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Question text
        </label>
        <textarea
          id={`quiz-prompt-${lessonId}`}
          name="prompt"
          rows={3}
          minLength={3}
          maxLength={300}
          required
          className="min-h-20 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {answerOptions.map((optionLabel, index) => {
          const optionName = `option${index + 1}`;
          const optionId = `quiz-${optionName}-${lessonId}`;
          const isOptional = index > 1;

          return (
            <div key={optionName}>
              <label
                htmlFor={optionId}
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Option {optionLabel}
                {isOptional && (
                  <span className="font-normal"> (optional)</span>
                )}
              </label>
              <input
                id={optionId}
                name={optionName}
                type="text"
                required={!isOptional}
                className="min-h-12 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
              />
            </div>
          );
        })}
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-gray-700">
          Correct answer
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {answerOptions.map((optionLabel, index) => {
            const radioId = `quiz-correct-${index}-${lessonId}`;

            return (
              <label
                key={radioId}
                htmlFor={radioId}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-gray-800"
              >
                <input
                  id={radioId}
                  type="radio"
                  name="correctIndex"
                  value={index}
                  defaultChecked={index === 0}
                  className="h-4 w-4 accent-usted-burgundy"
                />
                <span>Option {optionLabel}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p
          role="status"
          className="rounded-md bg-green-50 p-3 text-sm text-green-700"
        >
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-md bg-usted-burgundy px-4 py-3 font-semibold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Adding question..." : "Add question"}
      </button>
    </form>
  );
}
