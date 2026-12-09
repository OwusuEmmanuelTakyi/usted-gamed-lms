"use client";

import { useActionState, useEffect, useState } from "react";
import {
  generateQuizDraft,
  saveQuizDrafts,
  type Draft,
} from "@/app/lecturer/ai-quiz-actions";

type AiQuizGeneratorProps = {
  lessonId: string;
  courseId: string;
};

type EditableDraft = Draft & {
  included: boolean;
};

const answerLabels = ["A", "B", "C", "D"] as const;

export default function AiQuizGenerator({
  lessonId,
  courseId,
}: AiQuizGeneratorProps) {
  const [draftState, generateAction, generating] = useActionState(
    generateQuizDraft,
    null,
  );
  const [saveState, saveAction, saving] = useActionState(saveQuizDrafts, null);
  const [drafts, setDrafts] = useState<EditableDraft[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (draftState?.drafts) {
      setDrafts(
        draftState.drafts.map((draft) => ({
          ...draft,
          options: [...draft.options],
          included: true,
        })),
      );
      setRemaining(draftState.remaining);
    }
  }, [draftState]);

  function updatePrompt(index: number, value: string) {
    setDrafts((current) =>
      current.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, prompt: value } : draft,
      ),
    );
  }

  function updateOption(index: number, optionIndex: number, value: string) {
    setDrafts((current) =>
      current.map((draft, draftIndex) => {
        if (draftIndex !== index) {
          return draft;
        }
        const options: [string, string, string, string] = [
          ...draft.options,
        ];
        options[optionIndex] = value;
        return { ...draft, options };
      }),
    );
  }

  function updateCorrectIndex(index: number, correctIndex: number) {
    setDrafts((current) =>
      current.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, correctIndex } : draft,
      ),
    );
  }

  function updateIncluded(index: number, included: boolean) {
    setDrafts((current) =>
      current.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, included } : draft,
      ),
    );
  }

  const selectedDrafts = drafts
    .filter((draft) => draft.included)
    .map(({ prompt, options, correctIndex }) => ({
      prompt,
      options,
      correctIndex,
    }));

  return (
    <section className="space-y-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
      <form action={generateAction} className="space-y-3">
        <input type="hidden" name="lessonId" value={lessonId} />
        <input type="hidden" name="courseId" value={courseId} />
        <button
          type="submit"
          disabled={generating}
          className="min-h-12 w-full rounded-md bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {generating ? "Writing questions..." : "✨ Generate quiz with AI"}
        </button>
      </form>

      {draftState?.error && (
        <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-700">
          {draftState.error}
        </p>
      )}
      {saveState?.error && (
        <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-700">
          {saveState.error}
        </p>
      )}
      {saveState?.success && (
        <p role="status" className="rounded-md bg-green-100 p-3 text-sm text-green-700">
          {saveState.success}
        </p>
      )}
      {remaining !== null && (
        <p className="text-sm font-medium text-gray-700">
          {remaining} AI generations left today
        </p>
      )}

      {drafts.length > 0 && (
        <div className="space-y-4">
          {drafts.map((draft, index) => (
            <fieldset
              key={index}
              className="space-y-3 rounded-lg border border-gray-200 bg-white p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <legend className="text-sm font-semibold text-gray-900">
                  Question {index + 1}
                </legend>
                <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={draft.included}
                    onChange={(event) =>
                      updateIncluded(index, event.target.checked)
                    }
                    className="h-5 w-5 accent-blue-700"
                  />
                  Include
                </label>
              </div>

              <label
                htmlFor={`ai-prompt-${lessonId}-${index}`}
                className="block text-sm font-medium text-gray-700"
              >
                Question text
              </label>
              <input
                id={`ai-prompt-${lessonId}-${index}`}
                type="text"
                value={draft.prompt}
                maxLength={300}
                onChange={(event) => updatePrompt(index, event.target.value)}
                className="min-h-12 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
              />

              <div className="grid gap-3 sm:grid-cols-2">
                {draft.options.map((option, optionIndex) => (
                  <div key={optionIndex}>
                    <label
                      htmlFor={`ai-option-${lessonId}-${index}-${optionIndex}`}
                      className="mb-1 block text-sm font-medium text-gray-700"
                    >
                      Option {answerLabels[optionIndex]}
                    </label>
                    <input
                      id={`ai-option-${lessonId}-${index}-${optionIndex}`}
                      type="text"
                      value={option}
                      maxLength={150}
                      onChange={(event) =>
                        updateOption(index, optionIndex, event.target.value)
                      }
                      className="min-h-12 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
                    />
                  </div>
                ))}
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-gray-700">
                  Correct answer
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {answerLabels.map((label, optionIndex) => (
                    <label
                      key={label}
                      htmlFor={`ai-correct-${lessonId}-${index}-${optionIndex}`}
                      className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-gray-800"
                    >
                      <input
                        id={`ai-correct-${lessonId}-${index}-${optionIndex}`}
                        type="radio"
                        name={`ai-correct-${lessonId}-${index}`}
                        checked={draft.correctIndex === optionIndex}
                        onChange={() =>
                          updateCorrectIndex(index, optionIndex)
                        }
                        className="h-4 w-4 accent-blue-700"
                      />
                      Option {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </fieldset>
          ))}

          <p className="text-sm text-gray-700">
            AI can make mistakes. Check every question before saving.
          </p>

          <form action={saveAction} className="space-y-3">
            <input type="hidden" name="lessonId" value={lessonId} />
            <input type="hidden" name="courseId" value={courseId} />
            <input
              type="hidden"
              name="draftsJson"
              value={JSON.stringify(selectedDrafts)}
            />
            <button
              type="submit"
              disabled={saving || selectedDrafts.length === 0}
              className="min-h-12 w-full rounded-md bg-green-700 px-4 py-3 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving questions..." : "Save selected questions"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
