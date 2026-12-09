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
    <details className="group mt-6 overflow-hidden rounded-3xl border border-usted-burgundy/15 bg-gradient-to-br from-amber-50 via-white to-usted-cream shadow-sm">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 marker:hidden sm:px-6">
        <span className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-usted-burgundy text-2xl text-usted-gold shadow-sm">
            ✨
          </span>
          <span>
            <span className="block font-bold text-usted-charcoal">
              Ask your AI study buddy
            </span>
            <span className="mt-0.5 block text-sm text-gray-600">
              A little extra help, grounded in this lesson
            </span>
          </span>
        </span>
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-lg text-usted-burgundy shadow-sm transition-transform group-open:rotate-180"
        >
          ↓
        </span>
      </summary>

      <div className="space-y-5 border-t border-usted-burgundy/10 px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
        <p className="max-w-2xl text-sm leading-6 text-gray-700">
          You’re doing the right thing by asking questions. Tell me what feels
          unclear and we’ll work through it together.
        </p>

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
            className="block text-sm font-semibold text-usted-charcoal"
          >
            What would you like help understanding?
          </label>
          <textarea
            id={`tutor-question-${lessonId}`}
            name="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={500}
            placeholder="Ask about an idea, a definition, or a step in the lesson..."
            rows={3}
            required
            className="min-h-28 w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 leading-6 text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-usted-burgundy focus:outline-none focus:ring-4 focus:ring-usted-burgundy/10"
          />
          <div className="flex items-center justify-between gap-3 text-sm text-gray-500">
            <span>There are no silly questions.</span>
            <span aria-live="polite">{question.length}/500</span>
          </div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-usted-burgundy px-5 py-3 font-bold text-white shadow-sm transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            <span aria-hidden="true">{pending ? "✦" : "↗"}</span>
            {pending ? "Thinking it through..." : "Ask my study buddy"}
          </button>
        </form>

        {state?.error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
          >
            {state.error}
          </p>
        )}

        {remaining !== null && (
          <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm">
            <span aria-hidden="true">🌱</span>
            {remaining} {remaining === 1 ? "question" : "questions"} left today
          </p>
        )}

        {exchanges.length > 0 && (
          <div className="space-y-5" aria-live="polite">
            {exchanges.map((exchange, index) => (
              <article
                key={`${exchange.question}-${index}`}
                className="space-y-4 rounded-2xl border border-usted-burgundy/10 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-usted-cream px-4 py-3">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-usted-burgundy">
                    Your question
                  </p>
                  <p className="font-medium leading-6 text-usted-charcoal">
                    {exchange.question}
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-usted-gold/30 text-lg"
                  >
                    ✨
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 text-sm font-bold text-usted-burgundy">
                      Thanks for asking — let’s explore this together.
                    </p>
                    <p className="whitespace-pre-wrap leading-7 text-gray-800">
                      {exchange.answer}
                    </p>
                    <p className="mt-4 border-t border-gray-100 pt-3 text-sm leading-6 text-gray-600">
                      AI can make mistakes. If something looks wrong, check the
                      lesson or ask your lecturer.
                    </p>
                    <p className="mt-2 text-xs font-medium text-gray-500">
                      {exchange.remaining}{" "}
                      {exchange.remaining === 1 ? "question" : "questions"} left
                      today
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
