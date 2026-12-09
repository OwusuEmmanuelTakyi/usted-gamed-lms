import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";

export type UserRole = "student" | "lecturer" | "admin";

type UserWithRole = {
  userId: string;
  fullName: string;
  role: UserRole;
};

function isUserRole(role: unknown): role is UserRole {
  return role === "student" || role === "lecturer" || role === "admin";
}

// Get the verified user and their role from the profiles table.
export async function getCurrentUserWithRole(): Promise<UserWithRole | null> {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (
    !profile ||
    typeof profile.full_name !== "string" ||
    !isUserRole(profile.role)
  ) {
    return null;
  }

  return {
    userId: user.id,
    fullName: profile.full_name,
    role: profile.role,
  };
}

// Send signed-out users to login and users without access to the dashboard.
export async function requireRole(
  allowed: Array<UserRole>,
): Promise<UserWithRole> {
  const currentUser = await getCurrentUserWithRole();

  if (!currentUser) {
    redirect("/login");
  }

  if (!allowed.includes(currentUser.role)) {
    redirect("/dashboard");
  }

  return currentUser;
}
