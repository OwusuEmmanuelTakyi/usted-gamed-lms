"use server";

import { redirect } from "next/navigation";
import {
  emailForStudentId,
  isStudentIdTaken,
  isValidStudentId,
  normalizeStudentId,
  studentIdRules,
} from "@/src/lib/student-id";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; message?: string } | null;

// These actions run on the server and send form credentials to Supabase.
export async function login(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const identifier = formData.get("identifier");
  const password = formData.get("password");
  const invalid = { error: "Incorrect email, student ID or password." };

  if (
    typeof identifier !== "string" ||
    identifier.trim() === "" ||
    typeof password !== "string" ||
    password === ""
  ) {
    return invalid;
  }

  // An "@" means an email; anything else is treated as a student ID and
  // looked up on the server. Either way the same error hides which part
  // was wrong.
  let email = identifier.trim();
  if (!email.includes("@")) {
    const studentId = normalizeStudentId(email);
    const found = isValidStudentId(studentId)
      ? await emailForStudentId(studentId)
      : null;
    if (!found) {
      return invalid;
    }
    email = found;
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return invalid;
  }

  redirect("/dashboard");
}

export async function signup(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const fullName = formData.get("fullName");
  const email = formData.get("email");
  const password = formData.get("password");
  const studentId = normalizeStudentId(formData.get("studentId"));

  if (typeof fullName !== "string" || fullName.trim().length < 2) {
    return { error: "Full name must be at least 2 characters." };
  }

  if (!isValidStudentId(studentId)) {
    return { error: `Enter your student ID: ${studentIdRules}` };
  }

  if (typeof email !== "string" || email.trim() === "") {
    return { error: "Please enter your email address." };
  }

  if (typeof password !== "string" || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const taken = await isStudentIdTaken(studentId);
  if (taken === null) {
    return { error: "Sign up is unavailable right now. Please try again later." };
  }
  if (taken) {
    return {
      error:
        "That student ID is already registered. Log in instead, or ask an admin for help.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim(), student_id: studentId },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  if (error) {
    // The unique student ID index makes Supabase report a generic
    // database error if someone registered the same ID a moment ago.
    if (error.message.toLowerCase().includes("database error")) {
      return {
        error: "That student ID is already registered. Log in instead.",
      };
    }
    return { error: error.message };
  }

  if (!data.session) {
    return {
      message: "Account created. Check your email to confirm it, then log in.",
    };
  }

  redirect("/dashboard");
}

export async function requestPasswordReset(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = formData.get("email");

  if (typeof email !== "string" || email.trim() === "") {
    return { error: "Please enter your email address." };
  }

  const supabase = await createClient();

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
      },
    );

    if (error) {
      console.error("Password reset email request failed.");
    }
  } catch {
    // Keep the response the same so the form never reveals whether an email exists.
    console.error("Password reset email request failed.");
  }

  return {
    message:
      "If an account exists for that email, we have sent a reset link. Check your inbox.",
  };
}

export async function updatePassword(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");

  if (typeof password !== "string" || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  if (typeof confirmPassword !== "string" || password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return {
      error: "Could not update your password. Please request a new link.",
    };
  }

  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }

  redirect("/login");
}