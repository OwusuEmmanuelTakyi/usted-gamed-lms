"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { askTutor } from "@/app/courses/tutor-actions";

type AiTutorProps = {
  lessonId: string;
};

type TutorExchange = {
  question: string;
  answer: string;
  remaining: number;
};

export default function AiTutor({ lessonId }: AiTutorProps) {
  const [state, formAction, pending] = useActionState(askTutor, null);
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<TutorExchange[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submittedQuestionRef = useRef("");

  useEffect(() => {
    if (state?.answer) {
      const submittedQuestion = submittedQuestionRef.current.trim();
      if (submittedQuestion) {
        setExchanges((current) => [
          {
            question: submittedQuestion,
            answer: state.answer,
            remaining: state.remaining,
          },
          ...current,
        ]);
      }
      setRemaining(state.remaining);
      setQuestion("");
      submittedQuestionRef.current = "";
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <details className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm sm:p-6">
      <summary className="min-h-11 cursor-pointer font-semibold text-blue-900">
        🤖 Ask the AI tutor
      </summary>

      <div className="mt-4 space-y-5">
        <form
          ref={formRef}
          action={formAction}
          onSubmit={() => {
            submittedQuestionRef.current = question;
          }}
          className="space-y-3"
        >
          <input type="hidden" name="lessonId" value={lessonId} />
          <label
            htmlFor={`tutor-question-${lessonId}`}
            className="block text-sm font-medium text-gray-800"
          >
            What would you like to understand?
          </label>
          <textarea
            id={`tutor-question-${lessonId}`}
            name="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={500}
            rows={4}
            required
            className="min-h-28 w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <div className="text-right text-sm text-gray-600">
            {question.length}/500
          </div>
          <button
            type="submit"
            disabled={pending}
            className="min-h-12 w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Thinking..." : "Ask"}
          </button>
        </form>

        {state?.error && (
          <p
            role="alert"
            className="rounded-lg bg-red-100 p-3 text-sm text-red-700"
          >
            {state.error}
          </p>
        )}

        {remaining !== null && (
          <p className="text-sm font-medium text-gray-700">
            {remaining} questions left today
          </p>
        )}

        {exchanges.length > 0 && (
          <div className="space-y-4">
            {exchanges.map((exchange, index) => (
              <article
                key={`${exchange.question}-${index}`}
                className="space-y-3 rounded-lg border border-gray-200 bg-white p-4"
              >
                <p className="font-semibold text-gray-900">
                  {exchange.question}
                </p>
                <p className="whitespace-pre-wrap leading-7 text-gray-700">
                  {exchange.answer}
                </p>
                <p className="text-sm text-gray-600">
                  AI can make mistakes. If something looks wrong, check the
                  lesson or ask your lecturer.
                </p>
                {exchange.remaining !== undefined && (
                  <p className="text-sm font-medium text-gray-600">
                    {exchange.remaining} questions left today
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
