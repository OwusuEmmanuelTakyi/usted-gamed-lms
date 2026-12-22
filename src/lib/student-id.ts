import "server-only";
import { createAdminClient } from "@/src/lib/supabase/admin";

// Student IDs are stored in upper case, e.g. "5211040123" or "UEW/ICT/21/0042".
const studentIdPattern = /^[A-Z0-9][A-Z0-9/.\-]{3,19}$/;

export function normalizeStudentId(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function isValidStudentId(studentId: string): boolean {
  return studentIdPattern.test(studentId);
}

export const studentIdRules =
  "4 to 20 letters or numbers (you may also use / . or -).";

// Returns null when the check could not run (e.g. service key missing).
export async function isStudentIdTaken(
  studentId: string,
): Promise<boolean | null> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return null;
  }

  const { data, error } = await adminClient.rpc("student_id_taken", {
    p_student_id: studentId,
  });

  if (error || typeof data !== "boolean") {
    return null;
  }
  return data;
}

// Find the login email for a student ID. Server-only: never expose this.
export async function emailForStudentId(
  studentId: string,
): Promise<string | null> {
  const adminClient = createAdminClient();
  if (!adminClient) {
    return null;
  }

  const { data, error } = await adminClient.rpc("email_for_student_id", {
    p_student_id: studentId,
  });

  if (error || typeof data !== "string" || data === "") {
    return null;
  }
  return data;
}
