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
      <section className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-5">
        <h3 className="text-xl font-bold text-blue-950">
          Score: {result.score}/{result.total}
        </h3>
        <p className="font-semibold text-blue-900">
          {result.perfect
            ? "🎯 Perfect score!"
            : result.passed
              ? "✅ You passed!"
              : "Not yet - review the lesson and try again 💪"}
        </p>
        {result.xp_gained > 0 && (
          <p className="text-2xl font-extrabold text-green-800">
            +{result.xp_gained} XP
          </p>
        )}
        <p className="font-medium text-gray-800">
          🔥 {result.streak}-day streak
        </p>
        {result.leveled_up && (
          <p className="rounded-lg bg-yellow-100 p-3 font-semibold text-yellow-950">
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
              className="rounded-xl border border-gray-200 bg-white p-4"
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
    <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <header className="mb-5">
        <h2 className="text-xl font-bold text-gray-900">Quick quiz 🧠</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Pass with 60% for +20 XP. A perfect score gives +10 more!
        </p>
        {bestScore !== null && (
          <p className="mt-2 text-sm font-medium text-blue-800">
            Your best: {bestScore}/{questions.length}
          </p>
        )}
      </header>

      {result ? (
        <div className="space-y-4">
          <QuizResultCard result={result} questions={questions} />
          <button
            type="button"
            onClick={onTryAgain}
            className="min-h-12 rounded-lg border border-blue-700 px-5 py-3 font-semibold text-blue-800 hover:bg-blue-50"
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
              className="space-y-2 rounded-xl border border-gray-200 p-4"
            >
              <legend className="px-1 font-semibold text-gray-900">
                {questionIndex + 1}. {question.prompt}
              </legend>
              <div className="space-y-2">
                {question.options.map((option, optionIndex) => {
                  const inputId = `${question.id}-answer-${optionIndex}`;

                  return (
                    <label
                      key={inputId}
                      htmlFor={inputId}
                      className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-gray-800 hover:bg-gray-50"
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
                        className="h-4 w-4 shrink-0 accent-blue-700"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {state?.error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={!allAnswered || pending}
            className="min-h-12 w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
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
