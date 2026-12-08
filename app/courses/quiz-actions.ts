"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

export type QuizResult = {
  score: number;
  total: number;
  passed: boolean;
  perfect: boolean;
  xp_gained: number;
  total_xp: number;
  level: number;
  leveled_up: boolean;
  streak: number;
  new_badges: Array<{
    code: string;
    name: string;
    icon: string;
    description: string;
  }>;
  results: Array<{
    question_id: string;
    correct: boolean;
    correct_index: number;
  }>;
};

type QuizActionState = { error?: string; result?: QuizResult } | null;

const GENERIC_ERROR = "Something went wrong. Please try again.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBadge(
  value: unknown,
): value is QuizResult["new_badges"][number] {
  return (
    isRecord(value) &&
    typeof value.code === "string" &&
    typeof value.name === "string" &&
    typeof value.icon === "string" &&
    typeof value.description === "string"
  );
}

function isQuestionResult(
  value: unknown,
): value is QuizResult["results"][number] {
  return (
    isRecord(value) &&
    typeof value.question_id === "string" &&
    typeof value.correct === "boolean" &&
    Number.isInteger(value.correct_index) &&
    Number(value.correct_index) >= 0 &&
    Number(value.correct_index) <= 3
  );
}

function isQuizResult(value: unknown): value is QuizResult {
  if (
    isRecord(value) &&
    typeof value.score === "number" &&
    typeof value.total === "number" &&
    typeof value.passed === "boolean" &&
    typeof value.perfect === "boolean" &&
    typeof value.xp_gained === "number" &&
    typeof value.total_xp === "number" &&
    typeof value.level === "number" &&
    typeof value.leveled_up === "boolean" &&
    typeof value.streak === "number" &&
    Array.isArray(value.new_badges) &&
    Array.isArray(value.results)
  ) {
    const badges: unknown[] = value.new_badges;
    const results: unknown[] = value.results;
    return badges.every(isBadge) && results.every(isQuestionResult);
  }

  return false;
}

export async function submitQuiz(
  _prevState: QuizActionState,
  formData: FormData,
): Promise<QuizActionState> {
  await requireRole(["student"]);

  const lessonIdValue = formData.get("lessonId");
  const courseIdValue = formData.get("courseId");
  if (
    typeof lessonIdValue !== "string" ||
    lessonIdValue.trim() === "" ||
    typeof courseIdValue !== "string" ||
    courseIdValue.trim() === ""
  ) {
    return { error: GENERIC_ERROR };
  }

  const answers = Object.create(null) as Record<string, number>;
  for (const [name, value] of formData.entries()) {
    if (!name.startsWith("q_") || typeof value !== "string") {
      continue;
    }

    const questionId = name.slice(2);
    const optionIndex = Number(value);
    if (
      questionId !== "" &&
      /^[0-3]$/.test(value) &&
      Number.isInteger(optionIndex) &&
      optionIndex >= 0 &&
      optionIndex <= 3
    ) {
      answers[questionId] = optionIndex;
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_quiz", {
    p_lesson_id: lessonIdValue.trim(),
    p_answers: answers,
  });

  if (error) {
    return { error: GENERIC_ERROR };
  }

  const result: unknown = data;
  if (!isQuizResult(result)) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath("/dashboard");
  return { result };
}
