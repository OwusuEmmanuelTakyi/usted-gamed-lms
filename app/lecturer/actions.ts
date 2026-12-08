"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;
type SupabaseError = { code: string; message: string };

const GENERIC_ERROR = "Something went wrong. Please try again.";

function readText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" ? value : null;
}

function readOptionalText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (value === null) {
    return "";
  }
  return typeof value === "string" ? value : null;
}

// Show database details only for errors caused by invalid input.
function supabaseErrorState(error: SupabaseError): ActionState {
  const isValidationError =
    error.code.startsWith("22") ||
    error.code === "23502" ||
    error.code === "23514";

  return { error: isValidationError ? error.message : GENERIC_ERROR };
}

function revalidateCoursePages(courseId: string): void {
  revalidatePath("/lecturer");
  revalidatePath(`/lecturer/courses/${courseId}`);
}

export async function createCourse(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { userId } = await requireRole(["lecturer", "admin"]);
  const titleValue = readText(formData, "title");
  const descriptionValue = readOptionalText(formData, "description");

  if (
    titleValue === null ||
    titleValue.trim().length < 3 ||
    titleValue.trim().length > 120
  ) {
    return { error: "Course title must be between 3 and 120 characters." };
  }

  if (descriptionValue === null) {
    return { error: "Please enter a valid course description." };
  }

  if (descriptionValue.length > 1000) {
    return { error: "Description must be 1000 characters or fewer." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .insert({
      lecturer_id: userId,
      title: titleValue.trim(),
      description: descriptionValue.trim(),
    })
    .select("id")
    .single();

  if (error) {
    return supabaseErrorState(error);
  }

  revalidatePath("/lecturer");
  redirect(`/lecturer/courses/${data.id}`);
}

export async function updateCourse(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = readText(formData, "courseId")?.trim();
  const titleValue = readText(formData, "title");
  const descriptionValue = readOptionalText(formData, "description");

  if (!courseId) {
    return { error: "Please select a valid course." };
  }

  if (
    titleValue === null ||
    titleValue.trim().length < 3 ||
    titleValue.trim().length > 120
  ) {
    return { error: "Course title must be between 3 and 120 characters." };
  }

  if (descriptionValue === null) {
    return { error: "Please enter a valid course description." };
  }

  if (descriptionValue.length > 1000) {
    return { error: "Description must be 1000 characters or fewer." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .update({
      title: titleValue.trim(),
      description: descriptionValue.trim(),
    })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (error) {
    return supabaseErrorState(error);
  }
  if (!data) {
    return { error: GENERIC_ERROR };
  }

  revalidateCoursePages(courseId);
  return { success: "Course updated." };
}

export async function togglePublish(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = readText(formData, "courseId")?.trim();
  const publish = readText(formData, "publish");

  if (!courseId) {
    return { error: "Please select a valid course." };
  }
  if (publish !== "true" && publish !== "false") {
    return { error: "Please choose a valid publish setting." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .update({ is_published: publish === "true" })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (error) {
    return supabaseErrorState(error);
  }
  if (!data) {
    return { error: GENERIC_ERROR };
  }

  revalidateCoursePages(courseId);
  return { success: publish === "true" ? "Course published." : "Course unpublished." };
}

export async function deleteCourse(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = readText(formData, "courseId")?.trim();

  if (!courseId) {
    return { error: "Please select a valid course." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .delete()
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (error) {
    return supabaseErrorState(error);
  }
  if (!data) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath("/lecturer");
  redirect("/lecturer");
}

export async function addModule(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const courseId = readText(formData, "courseId")?.trim();
  const titleValue = readText(formData, "title");

  if (!courseId) {
    return { error: "Please select a valid course." };
  }
  if (
    titleValue === null ||
    titleValue.trim().length < 2 ||
    titleValue.trim().length > 120
  ) {
    return { error: "Module title must be between 2 and 120 characters." };
  }

  const supabase = await createClient();
  const { data: highestModule, error: positionError } = await supabase
    .from("modules")
    .select("position")
    .eq("course_id", courseId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) {
    return supabaseErrorState(positionError);
  }

  const position = (highestModule?.position ?? 0) + 1;
  const { error } = await supabase.from("modules").insert({
    course_id: courseId,
    title: titleValue.trim(),
    position,
  });

  if (error) {
    return supabaseErrorState(error);
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Module added." };
}

export async function deleteModule(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const moduleId = readText(formData, "moduleId")?.trim();
  const courseId = readText(formData, "courseId")?.trim();

  if (!moduleId || !courseId) {
    return { error: "Please select a valid module and course." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("modules")
    .delete()
    .eq("id", moduleId)
    .eq("course_id", courseId)
    .select("id")
    .maybeSingle();

  if (error) {
    return supabaseErrorState(error);
  }
  if (!data) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Module deleted." };
}

export async function addLesson(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const moduleId = readText(formData, "moduleId")?.trim();
  const courseId = readText(formData, "courseId")?.trim();
  const titleValue = readText(formData, "title");
  const content = readOptionalText(formData, "content");
  const videoUrlValue = readOptionalText(formData, "videoUrl");

  if (!moduleId || !courseId) {
    return { error: "Please select a valid module and course." };
  }
  if (
    titleValue === null ||
    titleValue.trim().length < 2 ||
    titleValue.trim().length > 120
  ) {
    return { error: "Lesson title must be between 2 and 120 characters." };
  }
  if (content === null || videoUrlValue === null) {
    return { error: "Please enter valid lesson details." };
  }

  const videoUrl = videoUrlValue.trim();
  if (videoUrl !== "" && !videoUrl.startsWith("https://")) {
    return { error: "Video URL must start with https://." };
  }

  const supabase = await createClient();
  const { data: module, error: moduleError } = await supabase
    .from("modules")
    .select("id")
    .eq("id", moduleId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (moduleError) {
    return supabaseErrorState(moduleError);
  }
  if (!module) {
    return { error: "That module could not be found in this course." };
  }

  const { data: highestLesson, error: positionError } = await supabase
    .from("lessons")
    .select("position")
    .eq("module_id", moduleId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) {
    return supabaseErrorState(positionError);
  }

  const position = (highestLesson?.position ?? 0) + 1;
  const { error } = await supabase.from("lessons").insert({
    module_id: moduleId,
    title: titleValue.trim(),
    content,
    video_url: videoUrl || null,
    position,
  });

  if (error) {
    return supabaseErrorState(error);
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Lesson added." };
}

export async function updateLesson(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const lessonId = readText(formData, "lessonId")?.trim();
  const courseId = readText(formData, "courseId")?.trim();
  const titleValue = readText(formData, "title");
  const content = readOptionalText(formData, "content");
  const videoUrlValue = readOptionalText(formData, "videoUrl");

  if (!lessonId || !courseId) {
    return { error: "Please select a valid lesson and course." };
  }
  if (
    titleValue === null ||
    titleValue.trim().length < 2 ||
    titleValue.trim().length > 120
  ) {
    return { error: "Lesson title must be between 2 and 120 characters." };
  }
  if (content === null || videoUrlValue === null) {
    return { error: "Please enter valid lesson details." };
  }

  const videoUrl = videoUrlValue.trim();
  if (videoUrl !== "" && !videoUrl.startsWith("https://")) {
    return { error: "Video URL must start with https://." };
  }

  const supabase = await createClient();
  const { data: modules, error: modulesError } = await supabase
    .from("modules")
    .select("id")
    .eq("course_id", courseId);

  if (modulesError) {
    return supabaseErrorState(modulesError);
  }

  const moduleIds = modules.map((module) => module.id);
  if (moduleIds.length === 0) {
    return { error: GENERIC_ERROR };
  }

  const { data, error } = await supabase
    .from("lessons")
    .update({
      title: titleValue.trim(),
      content,
      video_url: videoUrl || null,
    })
    .eq("id", lessonId)
    .in("module_id", moduleIds)
    .select("id")
    .maybeSingle();

  if (error) {
    return supabaseErrorState(error);
  }
  if (!data) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Lesson updated." };
}

export async function deleteLesson(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);
  const lessonId = readText(formData, "lessonId")?.trim();
  const courseId = readText(formData, "courseId")?.trim();

  if (!lessonId || !courseId) {
    return { error: "Please select a valid lesson and course." };
  }

  const supabase = await createClient();
  const { data: modules, error: modulesError } = await supabase
    .from("modules")
    .select("id")
    .eq("course_id", courseId);

  if (modulesError) {
    return supabaseErrorState(modulesError);
  }

  const moduleIds = modules.map((module) => module.id);
  if (moduleIds.length === 0) {
    return { error: GENERIC_ERROR };
  }

  const { data, error } = await supabase
    .from("lessons")
    .delete()
    .eq("id", lessonId)
    .in("module_id", moduleIds)
    .select("id")
    .maybeSingle();

  if (error) {
    return supabaseErrorState(error);
  }
  if (!data) {
    return { error: GENERIC_ERROR };
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Lesson deleted." };
}
