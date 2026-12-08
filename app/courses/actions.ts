"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/src/lib/auth";
import type { RewardResult } from "@/src/lib/gamification";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;
type CompleteActionState = { error?: string; reward?: RewardResult } | null;

function readId(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isBadgeInfo(
  value: unknown,
): value is RewardResult["new_badges"][number] {
  return (
    isRecord(value) &&
    typeof value.code === "string" &&
    typeof value.name === "string" &&
    typeof value.icon === "string" &&
    typeof value.description === "string"
  );
}

function isRewardResult(value: unknown): value is RewardResult {
  return (
    isRecord(value) &&
    typeof value.already_done === "boolean" &&
    typeof value.xp_gained === "number" &&
    typeof value.total_xp === "number" &&
    typeof value.level === "number" &&
    typeof value.leveled_up === "boolean" &&
    typeof value.streak === "number" &&
    typeof value.course_completed === "boolean" &&
    Array.isArray(value.new_badges) &&
    value.new_badges.every(isBadgeInfo)
  );
}

// Enrol the signed-in student without trusting an ID from the form.
export async function enroll(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(["student"]);
  const courseId = readId(formData, "courseId");

  if (!courseId) {
    return { error: "Please choose a valid course." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").insert({
    student_id: user.userId,
    course_id: courseId,
  });

  if (error && error.code !== "23505") {
    return {
      error: "Could not enrol you in this course. Please try again.",
    };
  }

  revalidatePath("/courses");
  revalidatePath("/my-learning");
  redirect(`/courses/${courseId}`);
}

export async function markLessonComplete(
  _prevState: CompleteActionState,
  formData: FormData,
): Promise<CompleteActionState> {
  await requireRole(["student"]);
  const lessonId = readId(formData, "lessonId");
  const courseId = readId(formData, "courseId");

  if (!lessonId || !courseId) {
    return { error: "Something went wrong. Please try again." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson_id: lessonId,
  });

  if (error) {
    return { error: "Something went wrong. Please try again." };
  }

  const reward: unknown = data;
  if (!isRewardResult(reward)) {
    return { error: "Something went wrong. Please try again." };
  }

  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/dashboard");
  return { reward };
}
