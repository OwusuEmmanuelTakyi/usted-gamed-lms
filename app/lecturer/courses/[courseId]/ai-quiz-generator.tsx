"use client";

import { useActionState, useState } from "react";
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
  const [draftEdits, setDraftEdits] = useState<
    Record<number, Partial<EditableDraft>>
  >({});
  const drafts: EditableDraft[] = (draftState?.drafts ?? []).map(
    (draft, index) => {
      const edits = draftEdits[index];
      return {
        ...draft,
        ...edits,
        options: edits?.options ?? draft.options,
        included: edits?.included ?? true,
      };
    },
  );

  function updatePrompt(index: number, value: string) {
    setDraftEdits((current) => ({
      ...current,
      [index]: { ...current[index], prompt: value },
    }));
  }

  function updateOption(index: number, optionIndex: number, value: string) {
    const options: [string, string, string, string] = [
      ...drafts[index].options,
    ];
    options[optionIndex] = value;
    setDraftEdits((current) => ({
      ...current,
      [index]: { ...current[index], options },
    }));
  }

  function updateCorrectIndex(index: number, correctIndex: number) {
    setDraftEdits((current) => ({
      ...current,
      [index]: { ...current[index], correctIndex },
    }));
  }

  function updateIncluded(index: number, included: boolean) {
    setDraftEdits((current) => ({
      ...current,
      [index]: { ...current[index], included },
    }));
  }

  const selectedDrafts = drafts
    .filter((draft) => draft.included)
    .map(({ prompt, options, correctIndex }) => ({
      prompt,
      options,
      correctIndex,
    }));

  return (
    <section className="space-y-4 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-usted-cream p-4 shadow-sm sm:p-5">
      <header className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-usted-burgundy text-xl text-usted-gold">
          ✨
        </span>
        <div>
          <h3 className="font-bold text-usted-charcoal">AI question studio</h3>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            Get a first draft from your lesson. You stay in control: review,
            edit, and choose what to keep.
          </p>
        </div>
      </header>

      <form
        action={generateAction}
        onSubmit={() => setDraftEdits({})}
        className="space-y-3"
      >
        <input type="hidden" name="lessonId" value={lessonId} />
        <input type="hidden" name="courseId" value={courseId} />
        <button
          type="submit"
          disabled={generating}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-usted-burgundy px-5 py-3 font-bold text-white shadow-sm transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <span aria-hidden="true">{generating ? "✦" : "✧"}</span>
          {generating ? "Carefully writing questions..." : "Create a quiz draft"}
        </button>
      </form>

      {draftState?.error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">
          {draftState.error}
        </p>
      )}
      {saveState?.error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">
          {saveState.error}
        </p>
      )}
      {saveState?.success && (
        <p role="status" className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium leading-6 text-green-800">
          {saveState.success}
        </p>
      )}
      {draftState?.remaining !== undefined && (
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm">
          <span aria-hidden="true">🌱</span>
          {draftState.remaining}{" "}
          {draftState.remaining === 1 ? "AI generation" : "AI generations"}{" "}
          left today
        </p>
      )}

      {drafts.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-usted-charcoal">
            Your draft questions
            <span className="ml-2 font-normal text-stone-600">
              ({selectedDrafts.length} of {drafts.length} selected)
            </span>
          </p>
          {drafts.map((draft, index) => (
            <fieldset
              key={index}
              className={`space-y-3 rounded-2xl border bg-white p-4 shadow-sm transition-opacity sm:p-5 ${
                draft.included
                  ? "border-usted-burgundy/15"
                  : "border-stone-200 opacity-65"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <legend className="text-sm font-bold text-usted-charcoal">
                  <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-usted-cream text-xs text-usted-burgundy">
                    {index + 1}
                  </span>
                  Question draft
                </legend>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-stone-200 px-3 text-sm font-semibold text-stone-700 transition-colors hover:bg-usted-cream">
                  <input
                    type="checkbox"
                    checked={draft.included}
                    onChange={(event) =>
                      updateIncluded(index, event.target.checked)
                    }
                    className="h-5 w-5 accent-usted-burgundy"
                  />
                  Include
                </label>
              </div>

              <label
                htmlFor={`ai-prompt-${lessonId}-${index}`}
                className="block text-sm font-semibold text-stone-700"
              >
                Question
              </label>
              <input
                id={`ai-prompt-${lessonId}-${index}`}
                type="text"
                value={draft.prompt}
                maxLength={300}
                onChange={(event) => updatePrompt(index, event.target.value)}
                className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-usted-burgundy focus:outline-none focus:ring-4 focus:ring-usted-burgundy/10"
              />

              <div className="grid gap-3 sm:grid-cols-2">
                {draft.options.map((option, optionIndex) => (
                  <div key={optionIndex}>
                    <label
                      htmlFor={`ai-option-${lessonId}-${index}-${optionIndex}`}
                      className="mb-1 block text-sm font-semibold text-stone-700"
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
                      className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-usted-burgundy focus:outline-none focus:ring-4 focus:ring-usted-burgundy/10"
                    />
                  </div>
                ))}
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-stone-700">
                  Which option is correct?
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {answerLabels.map((label, optionIndex) => (
                    <label
                      key={label}
                      htmlFor={`ai-correct-${lessonId}-${index}-${optionIndex}`}
                      className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                        draft.correctIndex === optionIndex
                          ? "border-green-300 bg-green-50 text-green-900"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-usted-cream"
                      }`}
                    >
                      <input
                        id={`ai-correct-${lessonId}-${index}-${optionIndex}`}
                        type="radio"
                        name={`ai-correct-${lessonId}-${index}`}
                        checked={draft.correctIndex === optionIndex}
                        onChange={() =>
                          updateCorrectIndex(index, optionIndex)
                        }
                        className="h-4 w-4 accent-green-700"
                      />
                      <span>
                        Option {label}
                        {draft.correctIndex === optionIndex && (
                          <span className="ml-1" aria-hidden="true">
                            ✓
                          </span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </fieldset>
          ))}

          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            <span className="font-bold">You’re the expert.</span> AI can make
            mistakes, so please check each question and answer before saving.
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
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-green-800 px-5 py-3 font-bold text-white shadow-sm transition-colors hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span aria-hidden="true">{saving ? "✦" : "✓"}</span>
              {saving ? "Adding your questions..." : "Save selected questions"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
