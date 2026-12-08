"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type ActionState = { error?: string; success?: string } | null;

const ADD_ERROR =
  "Could not add the question. Check that it has at least 2 options and a correct answer.";
const DELETE_ERROR = "Could not delete the question. Please try again.";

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

export async function addQuizQuestion(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);

  const lessonId = readText(formData, "lessonId")?.trim();
  const courseId = readText(formData, "courseId")?.trim();
  const prompt = readText(formData, "prompt")?.trim();
  const optionValues = [
    readOptionalText(formData, "option1"),
    readOptionalText(formData, "option2"),
    readOptionalText(formData, "option3"),
    readOptionalText(formData, "option4"),
  ];
  const correctIndexValue = readText(formData, "correctIndex");

  if (
    !lessonId ||
    !courseId ||
    !prompt ||
    prompt.length < 3 ||
    prompt.length > 300 ||
    optionValues.some((option) => option === null) ||
    correctIndexValue === null ||
    !/^[0-3]$/.test(correctIndexValue)
  ) {
    return { error: ADD_ERROR };
  }

  const selectedIndex = Number(correctIndexValue);
  const options: string[] = [];
  let mappedCorrectIndex: number | null = null;

  optionValues.forEach((value, originalIndex) => {
    const option = value?.trim() ?? "";
    if (option !== "") {
      if (originalIndex === selectedIndex) {
        mappedCorrectIndex = options.length;
      }
      options.push(option);
    }
  });

  if (options.length < 2 || mappedCorrectIndex === null) {
    return { error: ADD_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_quiz_question", {
    p_lesson_id: lessonId,
    p_prompt: prompt,
    p_options: options,
    p_correct_index: mappedCorrectIndex,
  });

  if (error) {
    return { error: ADD_ERROR };
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Question added." };
}

export async function deleteQuizQuestion(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole(["lecturer", "admin"]);

  const questionId = readText(formData, "questionId")?.trim();
  const courseId = readText(formData, "courseId")?.trim();
  if (!questionId || !courseId) {
    return { error: DELETE_ERROR };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quiz_questions")
    .delete()
    .eq("id", questionId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: DELETE_ERROR };
  }

  revalidatePath(`/lecturer/courses/${courseId}`);
  return { success: "Question deleted." };
}
