"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromDateTimeLocal } from "@/src/lib/assignments";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

export type AssignmentActionState = { error?: string; success?: string } | null;

const GENERIC_ERROR = "Something went wrong. Please try again.";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

type AssignmentFields = {
  title: string;
  instructions: string | null;
  due_at: string | null;
  max_points: number;
  allow_late: boolean;
};

function readAssignment(
  formData: FormData,
): { fields: AssignmentFields } | { error: string } {
  const title = text(formData, "title");
  const instructions = text(formData, "instructions");
  const dueValue = text(formData, "dueAt");
  const maxPoints = Number(text(formData, "maxPoints") || "100");

  if (title.length < 3 || title.length > 200) {
    return { error: "Give the assignment a title of 3 to 200 characters." };
  }
  if (instructions.length > 10000) {
    return { error: "Instructions must be 10,000 characters or fewer." };
  }
  let dueAt: string | null = null;
  if (dueValue) {
    dueAt = fromDateTimeLocal(dueValue);
    if (!dueAt) {
      return { error: "Pick a valid due date and time." };
    }
  }
  if (!Number.isInteger(maxPoints) || maxPoints < 1 || maxPoints > 1000) {
    return { error: "Points must be a whole number from 1 to 1000." };
  }

  return {
    fields: {
      title,
      instructions: instructions || null,
      due_at: dueAt,
      max_points: maxPoints,
      allow_late: formData.get("allowLate") === "on",
    },
  };
}

function revalidateAssignment(courseId: string, assignmentId?: string) {
  revalidatePath(`/lecturer/courses/${courseId}/assignments`);
  revalidatePath(`/courses/${courseId}`);
  if (assignmentId) {
    revalidatePath(`/lecturer/courses/${courseId}/assignments/${assignmentId}`);
    revalidatePath(`/courses/${courseId}/assignments/${assignmentId}`);
  }
}

export async function createAssignment(
  _prev: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = text(formData, "courseId");
  const parsed = readAssignment(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_assignments")
    .insert({
      course_id: courseId,
      ...parsed.fields,
      is_published: formData.get("publish") === "on",
    })
    .select("id")
    .single();

  if (error) {
    return {
      error:
        error.code === "42501"
          ? "You can only add assignments to your own courses."
          : GENERIC_ERROR,
    };
  }

  revalidateAssignment(courseId);
  redirect(`/lecturer/courses/${courseId}/assignments/${data.id}`);
}

export async function updateAssignment(
  _prev: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = text(formData, "courseId");
  const assignmentId = text(formData, "assignmentId");
  const parsed = readAssignment(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_assignments")
    .update(parsed.fields)
    .eq("id", assignmentId)
    .eq("course_id", courseId)
    .select("id");

  if (error || !data?.length) {
    return { error: GENERIC_ERROR };
  }

  revalidateAssignment(courseId, assignmentId);
  return { success: "Changes saved." };
}

export async function setAssignmentPublished(
  _prev: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = text(formData, "courseId");
  const assignmentId = text(formData, "assignmentId");
  const publish = text(formData, "publish") === "true";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_assignments")
    .update({ is_published: publish })
    .eq("id", assignmentId)
    .eq("course_id", courseId)
    .select("id");

  if (error || !data?.length) {
    return { error: GENERIC_ERROR };
  }

  revalidateAssignment(courseId, assignmentId);
  return {
    success: publish
      ? "Published. Enrolled students have been notified."
      : "Hidden from students.",
  };
}

export async function deleteAssignment(
  _prev: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = text(formData, "courseId");
  const assignmentId = text(formData, "assignmentId");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_assignments")
    .delete()
    .eq("id", assignmentId)
    .eq("course_id", courseId)
    .select("id");

  if (error || !data?.length) {
    return { error: GENERIC_ERROR };
  }

  revalidateAssignment(courseId);
  redirect(`/lecturer/courses/${courseId}/assignments`);
}

export async function gradeSubmission(
  _prev: AssignmentActionState,
  formData: FormData,
): Promise<AssignmentActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = text(formData, "courseId");
  const assignmentId = text(formData, "assignmentId");
  const submissionId = text(formData, "submissionId");
  const gradeValue = text(formData, "grade");
  const feedback = text(formData, "feedback");
  const grade = Number(gradeValue);

  if (gradeValue === "" || !Number.isInteger(grade) || grade < 0) {
    return { error: "Enter the grade as a whole number." };
  }
  if (feedback.length > 5000) {
    return { error: "Feedback must be 5,000 characters or fewer." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("grade_course_submission", {
    p_submission_id: submissionId,
    p_grade: grade,
    p_feedback: feedback,
  });

  if (error) {
    return {
      error: error.message.startsWith("Grade must be")
        ? `${error.message}.`
        : GENERIC_ERROR,
    };
  }

  revalidateAssignment(courseId, assignmentId);
  return { success: "Grade saved. The student has been notified." };
}
