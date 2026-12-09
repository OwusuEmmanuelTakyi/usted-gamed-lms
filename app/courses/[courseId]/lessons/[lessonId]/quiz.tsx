"use client";

import { useActionState, useState } from "react";
import { submitQuiz } from "@/app/courses/quiz-actions";
import type { QuizResult } from "@/app/courses/quiz-actions";

type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
};

type QuizProps = {
  courseId: string;
  lessonId: string;
  questions: QuizQuestion[];
  bestScore: number | null;
};

type QuizAttemptProps = QuizProps & {
  onTryAgain: () => void;
};

function levelTitle(level: number): string {
  switch (level) {
    case 1:
      return "Rookie";
    case 2:
      return "Explorer";
    case 3:
      return "Scholar";
    case 4:
      return "Achiever";
    case 5:
      return "Expert";
    case 6:
      return "Master";
    default:
      return "Legend";
  }
}

function QuizResultCard({
  result,
  questions,
}: {
  result: QuizResult;
  questions: QuizQuestion[];
}) {
  const resultsByQuestion = new Map(
    result.results.map((questionResult) => [
      questionResult.question_id,
      questionResult,
    ]),
  );

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-3xl border border-usted-burgundy/10 bg-gradient-to-br from-amber-50 via-white to-usted-cream p-5 sm:p-6">
        <p className="text-sm font-bold uppercase tracking-wider text-usted-burgundy">
          Your progress
        </p>
        <h3 className="text-2xl font-bold text-usted-charcoal">
          Score: {result.score}/{result.total}
        </h3>
        <p className="font-semibold text-usted-charcoal">
          {result.perfect
            ? "🎯 Outstanding work — a perfect score!"
            : result.passed
              ? "✅ You did it! Your effort is paying off."
              : "Every attempt helps you grow. Review the lesson and give it another go 💪"}
        </p>
        {result.xp_gained > 0 && (
          <p className="inline-flex rounded-full bg-green-100 px-4 py-2 text-xl font-extrabold text-green-900">
            +{result.xp_gained} XP
          </p>
        )}
        <p className="font-medium text-gray-800">
          🔥 {result.streak}-day streak
        </p>
        {result.leveled_up && (
          <p className="rounded-2xl bg-yellow-100 p-4 font-semibold text-yellow-950">
            ⬆️ Level up! You are now level {result.level}:{" "}
            {levelTitle(result.level)}
          </p>
        )}
        {result.xp_gained === 0 && result.passed && (
          <p className="text-sm text-gray-700">
            Retakes don&apos;t give extra XP, but they help you learn!
          </p>
        )}
      </section>

      {result.new_badges.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-gray-900">
            New badge unlocked!
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {result.new_badges.map((badge) => (
              <li
                key={badge.code}
                className="rounded-xl border border-amber-200 bg-amber-50 p-4"
              >
                <p className="text-2xl" aria-hidden="true">
                  {badge.icon}
                </p>
                <p className="mt-1 font-semibold text-gray-900">{badge.name}</p>
                <p className="mt-1 text-sm text-gray-600">
                  {badge.description}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ol className="space-y-3">
        {questions.map((question) => {
          const questionResult = resultsByQuestion.get(question.id);
          const correctOption =
            questionResult && question.options[questionResult.correct_index];

          return (
            <li
              key={question.id}
              className="rounded-2xl border border-usted-burgundy/10 bg-white p-4"
            >
              <div className="flex items-start gap-3">
                <span
                  aria-label={questionResult?.correct ? "Correct" : "Incorrect"}
                  className="text-xl"
                >
                  {questionResult?.correct ? "✅" : "❌"}
                </span>
                <div>
                  <p className="font-semibold text-gray-900">
                    {question.prompt}
                  </p>
                  {!questionResult?.correct && (
                    <p className="mt-2 text-sm text-gray-700">
                      Correct answer: {correctOption ?? "Not available"}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function QuizAttempt({
  courseId,
  lessonId,
  questions,
  bestScore,
  onTryAgain,
}: QuizAttemptProps) {
  const [state, formAction, pending] = useActionState(submitQuiz, null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const result = state?.result;
  const allAnswered = questions.every(
    (question) => answers[question.id] !== undefined,
  );

  return (
    <section className="mt-6 rounded-3xl border border-usted-burgundy/10 bg-white p-5 shadow-sm sm:p-7">
      <header className="mb-6">
        <p className="text-sm font-bold uppercase tracking-wider text-usted-burgundy">
          A chance to practise
        </p>
        <h2 className="mt-1 text-2xl font-bold text-usted-charcoal">
          Quick quiz 🧠
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Take a breath and do your best. Pass with 60% for +20 XP, and earn
          +10 more for a perfect score.
        </p>
        {bestScore !== null && (
          <p className="mt-4 inline-flex rounded-full bg-usted-cream px-3 py-2 text-sm font-semibold text-usted-burgundy">
            Your best so far: {bestScore}/{questions.length}
          </p>
        )}
      </header>

      {result ? (
        <div className="space-y-4">
          <QuizResultCard result={result} questions={questions} />
          <button
            type="button"
            onClick={onTryAgain}
            className="min-h-12 rounded-xl border border-usted-burgundy px-5 py-3 font-bold text-usted-burgundy transition-colors hover:bg-usted-cream"
          >
            Try again
          </button>
        </div>
      ) : (
        <form action={formAction} className="space-y-5">
          <input type="hidden" name="courseId" value={courseId} />
          <input type="hidden" name="lessonId" value={lessonId} />

          {questions.map((question, questionIndex) => (
            <fieldset
              key={question.id}
              className="space-y-3 rounded-2xl border border-gray-200 bg-usted-cream/60 p-4 sm:p-5"
            >
              <legend className="px-1 font-semibold leading-6 text-usted-charcoal">
                <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-usted-cream text-xs font-bold text-usted-burgundy">
                  {questionIndex + 1}
                </span>
                {question.prompt}
              </legend>
              <div className="space-y-2">
                {question.options.map((option, optionIndex) => {
                  const inputId = `${question.id}-answer-${optionIndex}`;

                  return (
                    <label
                      key={inputId}
                      htmlFor={inputId}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-gray-800 transition-colors ${
                        answers[question.id] === String(optionIndex)
                          ? "border-usted-burgundy bg-usted-cream ring-2 ring-usted-burgundy/10"
                          : "border-gray-200 bg-white hover:border-usted-burgundy/30 hover:bg-usted-cream/60"
                      }`}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name={`q_${question.id}`}
                        value={optionIndex}
                        checked={answers[question.id] === String(optionIndex)}
                        onChange={() =>
                          setAnswers((current) => ({
                            ...current,
                            [question.id]: String(optionIndex),
                          }))
                        }
                        disabled={pending}
                        className="h-4 w-4 shrink-0 accent-usted-burgundy"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {state?.error && (
            <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={!allAnswered || pending}
            className="min-h-12 w-full rounded-xl bg-usted-burgundy px-5 py-3 font-bold text-white shadow-sm transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Checking..." : "Check my answers"}
          </button>
        </form>
      )}
    </section>
  );
}

export default function Quiz(props: QuizProps) {
  const [attemptKey, setAttemptKey] = useState(0);

  return (
    <QuizAttempt
      key={attemptKey}
      {...props}
      onTryAgain={() => setAttemptKey((current) => current + 1)}
    />
  );
}
