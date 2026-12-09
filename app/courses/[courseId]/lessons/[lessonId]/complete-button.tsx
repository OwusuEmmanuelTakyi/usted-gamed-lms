"use client";

import Link from "next/link";
import { useActionState } from "react";
import { markLessonComplete } from "@/app/courses/actions";

type CompleteButtonProps = {
  courseId: string;
  lessonId: string;
  alreadyCompleted: boolean;
  nextLessonHref: string | null;
};

function levelTitle(level: number) {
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

function NextLessonLink({
  courseId,
  nextLessonHref,
}: Pick<CompleteButtonProps, "courseId" | "nextLessonHref">) {
  return (
    <Link
      href={nextLessonHref ?? `/courses/${courseId}`}
      className="inline-flex min-h-12 items-center justify-center rounded-lg bg-usted-burgundy px-5 py-3 font-semibold text-white hover:bg-usted-burgundy-deep"
    >
      {nextLessonHref ? "Next lesson" : "Back to course"}
    </Link>
  );
}

// Show the reward only after the server confirms the lesson completion.
export default function CompleteButton({
  courseId,
  lessonId,
  alreadyCompleted,
  nextLessonHref,
}: CompleteButtonProps) {
  const [state, formAction, pending] = useActionState(markLessonComplete, null);
  const reward = state?.reward;

  if ((alreadyCompleted && !reward) || reward?.already_done) {
    return (
      <section className="space-y-4 rounded-xl border border-green-200 bg-green-50 p-5">
        <p className="text-lg font-semibold text-green-900">
          Lesson completed ✓
        </p>
        <NextLessonLink
          courseId={courseId}
          nextLessonHref={nextLessonHref}
        />
      </section>
    );
  }

  if (reward) {
    return (
      <section className="space-y-5 rounded-xl border border-green-200 bg-green-50 p-5 sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-green-950">
            <span className="mr-2 inline-block motion-safe:animate-bounce">
              🎉
            </span>
            Lesson complete!
          </h2>
          <p className="mt-3 text-3xl font-extrabold text-green-800">
            +{reward.xp_gained} XP
          </p>
          <p className="mt-2 font-medium text-gray-800">
            🔥 {reward.streak}-day streak
          </p>
        </div>

        {reward.leveled_up && (
          <p className="rounded-lg bg-yellow-100 p-4 font-semibold text-yellow-950">
            ⬆️ Level up! You are now level {reward.level}:{" "}
            {levelTitle(reward.level)}
          </p>
        )}

        {reward.course_completed && (
          <p className="rounded-lg bg-amber-100 p-4 font-semibold text-amber-950">
            🏆 Course complete! +50 XP bonus
          </p>
        )}

        {reward.new_badges.length > 0 && (
          <div>
            <h3 className="mb-3 font-semibold text-gray-900">
              New badge unlocked!
            </h3>
            <ul className="grid gap-3 sm:grid-cols-2">
              {reward.new_badges.map((badge) => (
                <li
                  key={badge.code}
                  className="rounded-lg border border-green-200 bg-white p-4"
                >
                  <p className="text-2xl" aria-hidden="true">
                    {badge.icon}
                  </p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {badge.name}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    {badge.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <NextLessonLink
          courseId={courseId}
          nextLessonHref={nextLessonHref}
        />
      </section>
    );
  }

  return (
    <div>
      <form action={formAction}>
        <input type="hidden" name="courseId" value={courseId} />
        <input type="hidden" name="lessonId" value={lessonId} />
        <button
          type="submit"
          disabled={pending}
          className="min-h-14 w-full rounded-lg bg-usted-burgundy px-5 py-4 text-lg font-bold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving..." : "Complete lesson  +10 XP"}
        </button>
      </form>
      {state?.error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}
    </div>
  );
}
