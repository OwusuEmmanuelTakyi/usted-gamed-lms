"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;
type UserRole = "student" | "lecturer" | "admin";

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
  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Could not update this user's role. Please try again." };
  }

  revalidatePath("/admin/users");
  return { success: "Role updated." };
}
