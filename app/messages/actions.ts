"use server";

import { redirect } from "next/navigation";
import { requireRole } from "@/src/lib/auth";
import { chatBasePath } from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string } | null;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Open the conversation for a course (creating it the first time).
// Students pass only the course; lecturers also pass the student.
export async function startConversation(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole(["student", "lecturer", "admin"]);
  const courseId = formData.get("courseId");
  const studentId = formData.get("studentId");

  if (typeof courseId !== "string" || !uuidPattern.test(courseId)) {
    return { error: "Please choose a valid course." };
  }
  const forStudent =
    typeof studentId === "string" && studentId !== "" ? studentId : null;
  if (forStudent !== null && !uuidPattern.test(forStudent)) {
    return { error: "Please choose a valid student." };
  }
  if (user.role === "student" && forStudent !== null) {
    return { error: "Please choose a valid course." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_course_conversation", {
    p_course_id: courseId,
    p_student_id: forStudent,
  });

  if (error || typeof data !== "string") {
    return {
      error:
        user.role === "student"
          ? "Could not open a chat for this course. Make sure you are enrolled."
          : "Could not open a chat with this student. Please try again.",
    };
  }

  redirect(
    `${chatBasePath(user.role === "student" ? "student" : "lecturer")}/${data}`,
  );
}
