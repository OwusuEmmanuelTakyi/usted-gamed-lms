"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;
type UserRole = "student" | "lecturer" | "admin";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUserRole(role: FormDataEntryValue | null): role is UserRole {
  return role === "student" || role === "lecturer" || role === "admin";
}

export async function changeUserRole(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireRole(["admin"]);
  const submittedUserId = formData.get("userId");
  const role = formData.get("role");

  if (
    typeof submittedUserId !== "string" ||
    !isUserRole(role)
  ) {
    return { error: "Please choose a valid user and role." };
  }

  const userId = submittedUserId.trim();
  if (userId === "") {
    return { error: "Please choose a valid user and role." };
  }

  if (userId === admin.userId) {
    return { error: "You cannot change your own role." };
  }

  const supabase = await createClient();
  const { data: currentProfile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !currentProfile) {
    return { error: "Could not update this user's role. Please try again." };
  }

  if (
    currentProfile.role === "lecturer" &&
    role !== "lecturer" &&
    role !== "admin"
  ) {
    const { count, error: coursesError } = await supabase
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("lecturer_id", userId);

    if (coursesError) {
      return {
        error: "Could not check this lecturer's courses. Please try again.",
      };
    }

    if (count && count > 0) {
      const courseWord = count === 1 ? "course" : "courses";
      return {
        error: `This lecturer still owns ${count} ${courseWord}. Reassign them first on the Courses page.`,
      };
    }
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Could not update this user's role. Please try again." };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return { success: "Role updated." };
}

export async function setCoursePublished(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireRole(["admin"]);
  void admin;

  const courseId = formData.get("courseId");
  const publish = formData.get("publish");
  if (
    typeof courseId !== "string" ||
    !uuidPattern.test(courseId) ||
    (publish !== "true" && publish !== "false")
  ) {
    return { error: "Please choose a valid course and publish status." };
  }

  const isPublished = publish === "true";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .update({ is_published: isPublished })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Could not update this course. Please try again." };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/admin");
  return {
    success: isPublished ? "Course published." : "Course unpublished.",
  };
}

export async function reassignCourse(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireRole(["admin"]);
  void admin;

  const courseId = formData.get("courseId");
  const lecturerId = formData.get("lecturerId");
  if (
    typeof courseId !== "string" ||
    !uuidPattern.test(courseId) ||
    typeof lecturerId !== "string" ||
    !uuidPattern.test(lecturerId)
  ) {
    return { error: "Please choose a valid course and lecturer." };
  }

  const supabase = await createClient();
  const { data: targetProfile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", lecturerId)
    .maybeSingle();

  if (profileError) {
    return { error: "Could not verify that lecturer. Please try again." };
  }
  if (
    !targetProfile ||
    (targetProfile.role !== "lecturer" && targetProfile.role !== "admin")
  ) {
    return { error: "Choose a lecturer or an admin." };
  }

  const { data, error } = await supabase
    .from("courses")
    .update({ lecturer_id: lecturerId })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Could not reassign this course. Please try again." };
  }

  revalidatePath("/admin/courses");
  revalidatePath("/admin/users");
  revalidatePath("/lecturer");
  return { success: "Course reassigned." };
}
