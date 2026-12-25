"use server";

import { revalidatePath } from "next/cache";
import { SUBMISSION_BUCKET } from "@/src/lib/assignments";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

export type SubmitState = { error?: string; success?: string; at?: number } | null;

// Messages raised on purpose by submit_course_assignment().
const KNOWN_ERRORS = [
  "The deadline has passed",
  "Write an answer or attach a file",
  "This work has already been graded",
  "You are not enrolled in this course",
  "Assignment not found",
];

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function submitAssignment(
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const user = await requireRole(["student"]);
  const courseId = text(formData, "courseId");
  const assignmentId = text(formData, "assignmentId");
  const body = text(formData, "body");
  const filePath = text(formData, "filePath") || null;
  const fileName = text(formData, "fileName") || null;
  const fileSize = Number(text(formData, "fileSize")) || null;

  if (body.length > 20000) {
    return { error: "Your answer must be 20,000 characters or fewer." };
  }
  if (filePath && !filePath.startsWith(`${assignmentId}/${user.userId}/`)) {
    return { error: "That file can't be used. Please attach it again." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_course_assignment", {
    p_assignment_id: assignmentId,
    p_body: body,
    p_file_path: filePath,
    p_file_name: fileName,
    p_file_size: fileSize,
  });

  if (error) {
    const known = KNOWN_ERRORS.find((message) => error.message.includes(message));
    return { error: known ? `${known}.` : "Could not hand in your work. Please try again." };
  }

  const result = data as {
    on_time: boolean;
    xp_gained: number;
    replaced_file: string | null;
  };

  // Tidy up the file this one replaced. Not critical if it fails.
  if (result.replaced_file) {
    await supabase.storage.from(SUBMISSION_BUCKET).remove([result.replaced_file]);
  }

  revalidatePath(`/courses/${courseId}`);
  revalidatePath(`/courses/${courseId}/assignments/${assignmentId}`);
  revalidatePath("/dashboard");

  const parts = ["Handed in. Your lecturer has been notified."];
  if (result.xp_gained > 0) {
    parts.push(`+${result.xp_gained} XP for handing in on time!`);
  } else if (!result.on_time) {
    parts.push("It was after the deadline, so it's marked as late.");
  }
  return { success: parts.join(" "), at: Date.now() };
}
