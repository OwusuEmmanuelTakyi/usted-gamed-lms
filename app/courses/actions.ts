"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;

function readId(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : null;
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

export async function leaveCourse(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(["student"]);
  const courseId = readId(formData, "courseId");

  if (!courseId) {
    return { error: "Please choose a valid course." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .delete()
    .eq("student_id", user.userId)
    .eq("course_id", courseId);

  if (error) {
    return { error: "Could not leave this course. Please try again." };
  }

  revalidatePath("/courses");
  revalidatePath("/my-learning");
  redirect("/my-learning");
}

export async function markLessonComplete(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(["student"]);
  const lessonId = readId(formData, "lessonId");
  const courseId = readId(formData, "courseId");

  if (!lessonId || !courseId) {
    return { error: "Please choose a valid lesson and course." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("lesson_progress").insert({
    student_id: user.userId,
    lesson_id: lessonId,
  });

  if (error && error.code !== "23505") {
    return {
      error: "Could not mark this lesson complete. Please try again.",
    };
  }

  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/my-learning");
  return { success: "Lesson completed!" };
}

export async function markLessonIncomplete(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(["student"]);
  const lessonId = readId(formData, "lessonId");
  const courseId = readId(formData, "courseId");

  if (!lessonId || !courseId) {
    return { error: "Please choose a valid lesson and course." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("lesson_progress")
    .delete()
    .eq("student_id", user.userId)
    .eq("lesson_id", lessonId);

  if (error) {
    return {
      error: "Could not update lesson progress. Please try again.",
    };
  }

  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/my-learning");
  return { success: "Marked as not done." };
}
