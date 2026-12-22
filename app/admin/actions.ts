"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/src/lib/auth";
import {
  isStudentIdTaken,
  isValidStudentId,
  normalizeStudentId,
  studentIdRules,
} from "@/src/lib/student-id";
import { createAdminClient } from "@/src/lib/supabase/admin";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;
export type CreateAccountState =
  | {
      error?: string;
      values?: {
        fullName: string;
        email: string;
        role: string;
        studentId: string;
      };
      created?: {
        userId: string;
        fullName: string;
        email: string;
        role: UserRole;
        studentId: string | null;
      };
    }
  | null;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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

// Enrol a student in a course on their behalf.
export async function enrollStudent(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["admin"]);

  const studentId = formData.get("studentId");
  const courseId = formData.get("courseId");
  if (
    typeof studentId !== "string" ||
    !uuidPattern.test(studentId) ||
    typeof courseId !== "string" ||
    !uuidPattern.test(courseId)
  ) {
    return { error: "Please choose a course." };
  }

  const supabase = await createClient();
  const { data: student, error: studentError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", studentId)
    .maybeSingle();

  if (studentError || !student) {
    return { error: "Could not find this student. Please try again." };
  }
  if (student.role !== "student") {
    return { error: "Only student accounts can be enrolled in courses." };
  }

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("is_published")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError || !course) {
    return { error: "Could not find that course. Please try again." };
  }
  if (!course.is_published) {
    return { error: "Publish this course before enrolling students." };
  }

  const { error } = await supabase
    .from("enrollments")
    .insert({ student_id: studentId, course_id: courseId });

  if (error) {
    if (error.code === "23505") {
      return { error: "This student is already enrolled in that course." };
    }
    return { error: "Could not enrol this student. Please try again." };
  }

  revalidatePath(`/admin/users/${studentId}`);
  revalidatePath("/admin/courses");
  revalidatePath("/admin");
  return { success: "Student enrolled." };
}

// Remove a student from a course. Their completed lessons and XP are kept.
export async function unenrollStudent(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["admin"]);

  const studentId = formData.get("studentId");
  const courseId = formData.get("courseId");
  if (
    typeof studentId !== "string" ||
    !uuidPattern.test(studentId) ||
    typeof courseId !== "string" ||
    !uuidPattern.test(courseId)
  ) {
    return { error: "Please choose a valid enrolment." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .delete()
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: "Could not remove this enrolment. Please try again." };
  }

  revalidatePath(`/admin/users/${studentId}`);
  revalidatePath("/admin/courses");
  revalidatePath("/admin");
  return { success: "Removed from course." };
}

// Create a login for a new student, lecturer or admin with a temporary password.
export async function createAccount(
  _prevState: CreateAccountState,
  formData: FormData,
): Promise<CreateAccountState> {
  await requireRole(["admin"]);

  const rawName = formData.get("fullName");
  const rawEmail = formData.get("email");
  const rawPassword = formData.get("password");
  const role = formData.get("role");

  const fullName = typeof rawName === "string" ? rawName.trim() : "";
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";
  const studentId = normalizeStudentId(formData.get("studentId"));
  const fail = (error: string): CreateAccountState => ({
    error,
    values: {
      fullName,
      email,
      role: typeof role === "string" ? role : "",
      studentId,
    },
  });

  if (fullName.length < 2 || fullName.length > 100) {
    return fail("Enter the person's full name.");
  }
  if (!emailPattern.test(email) || email.length > 254) {
    return fail("Enter a valid email address.");
  }
  if (password.length < 8 || password.length > 72) {
    return fail("The temporary password must be 8 to 72 characters.");
  }
  if (!isUserRole(role)) {
    return fail("Choose a role for this account.");
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return fail("Account creation is not set up. Add SUPABASE_SERVICE_ROLE_KEY to the server environment.");
  }

  if (role === "student") {
    if (!isValidStudentId(studentId)) {
      return fail(`Enter the student ID: ${studentIdRules}`);
    }
    const taken = await isStudentIdTaken(studentId);
    if (taken === null) {
      return fail("Could not check that student ID. Please try again.");
    }
    if (taken) {
      return fail("Another account already uses that student ID.");
    }
  }

  const { data: created, error: createError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata:
        role === "student"
          ? { full_name: fullName, student_id: studentId }
          : { full_name: fullName },
    });

  if (createError || !created.user) {
    if (createError?.code === "email_exists") {
      return fail("An account with this email already exists.");
    }
    if (createError?.code === "weak_password") {
      return fail("That password is too weak for this project. Try a longer one.");
    }
    return fail("Could not create this account. Please try again.");
  }

  const newUserId = created.user.id;

  // Every new login starts as a student (see handle_new_user). Promote it
  // with the admin's own session so the usual role rules still apply.
  if (role !== "student") {
    const supabase = await createClient();
    const { data: updated, error: roleError } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", newUserId)
      .select("id")
      .maybeSingle();

    if (roleError || !updated) {
      // Don't leave a half-made account behind.
      await adminClient.auth.admin.deleteUser(newUserId);
      return fail("Could not set this account's role. Please try again.");
    }
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return {
    created: {
      userId: newUserId,
      fullName,
      email,
      role,
      studentId: role === "student" ? studentId : null,
    },
  };
}
