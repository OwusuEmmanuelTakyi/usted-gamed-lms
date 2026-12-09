import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import CourseEditForm from "./course-edit-form";
import CoursePublishForm from "./course-publish-form";
import DeleteCourseForm from "./delete-course-form";
import { AddModuleForm, DeleteModuleForm } from "./module-forms";
import {
  AddLessonForm,
  DeleteLessonForm,
  UpdateLessonForm,
} from "./lesson-forms";
import AddQuestionForm from "./add-question-form";
import DeleteQuestionButton from "./delete-question-button";
import AiQuizGenerator from "./ai-quiz-generator";

type CoursePageProps = {
  params: Promise<{ courseId: string }>;
};

async function CourseContent({ params }: CoursePageProps) {
  const { courseId } = await params;
  await requireRole(["lecturer", "admin"]);
  const supabase = await createClient();

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, title, description, is_published")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Could not load this course. Please try again.");
  }
  if (!course) {
    notFound();
  }

  const { data: modules, error: modulesError } = await supabase
    .from("modules")
    .select("id, title, position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });

  if (modulesError) {
    throw new Error("Could not load this course's modules. Please try again.");
  }

  const moduleIds = modules.map((module) => module.id);
  let lessons: {
    id: string;
    module_id: string;
    title: string;
    content: string | null;
    video_url: string | null;
    position: number;
  }[] = [];

  if (moduleIds.length > 0) {
    const { data: courseLessons, error: lessonsError } = await supabase
      .from("lessons")
      .select("id, module_id, title, content, video_url, position")
      .in("module_id", moduleIds)
      .order("position", { ascending: true });

    if (lessonsError) {
      throw new Error("Could not load this course's lessons. Please try again.");
    }

    lessons = courseLessons;
  }

  let quizQuestions: Array<{
    id: string;
    lesson_id: string;
    prompt: string;
    options: string[];
    position: number;
  }> = [];
  if (lessons.length > 0) {
    const { data, error } = await supabase
      .from("quiz_questions")
      .select("id, lesson_id, prompt, options, position")
      .in(
        "lesson_id",
        lessons.map((lesson) => lesson.id),
      )
      .order("position", { ascending: true });

    if (error) {
      throw new Error("Could not load quiz questions. Please try again.");
    }
    quizQuestions = data;
  }

  const questionIds = quizQuestions.map((question) => question.id);
  let answerKeys: Array<{ question_id: string; correct_index: number }> = [];
  if (questionIds.length > 0) {
    const { data, error } = await supabase
      .from("quiz_answer_keys")
      .select("question_id, correct_index")
      .in("question_id", questionIds);

    if (error) {
      throw new Error("Could not load quiz answers. Please try again.");
    }
    answerKeys = data;
  }

  const questionsByLesson = new Map<string, typeof quizQuestions>();
  for (const question of quizQuestions) {
    const lessonQuestions = questionsByLesson.get(question.lesson_id) ?? [];
    lessonQuestions.push(question);
    questionsByLesson.set(question.lesson_id, lessonQuestions);
  }
  const correctIndexByQuestion = new Map(
    answerKeys.map((answerKey) => [
      answerKey.question_id,
      answerKey.correct_index,
    ]),
  );

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/lecturer"
            className="text-sm font-medium text-usted-burgundy underline"
          >
            Back to my courses
          </Link>
          <h1 className="mt-3 text-3xl font-bold text-gray-900">
            {course.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/lecturer/courses/${courseId}/students`}
            className="inline-flex min-h-11 items-center rounded-xl border border-usted-burgundy/20 px-4 py-2 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            View students
          </Link>
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              course.is_published
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            {course.is_published ? "Published" : "Draft"}
          </span>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="space-y-6">
          {modules.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-gray-600">
              No modules yet. Add a module to start building this course.
            </p>
          ) : (
            modules.map((module) => {
              const moduleLessons = lessons.filter(
                (lesson) => lesson.module_id === module.id,
              );

              return (
                <article
                  key={module.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Module {module.position}
                      </p>
                      <h2 className="mt-1 text-xl font-semibold text-gray-900">
                        {module.title}
                      </h2>
                    </div>
                    <DeleteModuleForm
                      moduleId={module.id}
                      courseId={courseId}
                    />
                  </header>

                  {moduleLessons.length === 0 ? (
                    <p className="mt-5 text-sm text-gray-600">
                      No lessons in this module yet.
                    </p>
                  ) : (
                    <ol className="mt-5 space-y-3">
                      {moduleLessons.map((lesson) => {
                        const lessonQuestions =
                          questionsByLesson.get(lesson.id) ?? [];

                        return (
                          <li
                            key={lesson.id}
                            className="rounded-lg border border-gray-200 p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-medium text-gray-500">
                                  Lesson {lesson.position}
                                </p>
                                <h3 className="font-medium text-gray-900">
                                  {lesson.title}
                                </h3>
                              </div>
                              <div className="flex items-center gap-3">
                                <details>
                                  <summary className="cursor-pointer text-sm font-medium text-usted-burgundy underline">
                                    Edit
                                  </summary>
                                  <div className="mt-3 w-full min-w-64 rounded-lg border border-gray-200 bg-usted-cream p-4 sm:min-w-80">
                                    <UpdateLessonForm
                                      lessonId={lesson.id}
                                      courseId={courseId}
                                      title={lesson.title}
                                      content={lesson.content ?? ""}
                                      videoUrl={lesson.video_url ?? ""}
                                    />
                                  </div>
                                </details>
                                <DeleteLessonForm
                                  lessonId={lesson.id}
                                  courseId={courseId}
                                />
                              </div>
                            </div>

                            <details className="mt-4 border-t border-gray-200 pt-3">
                              <summary className="flex min-h-11 cursor-pointer items-center font-medium text-usted-burgundy">
                                Quiz ({lessonQuestions.length} questions)
                              </summary>
                              <div className="mt-3 space-y-4">
                                {lessonQuestions.length === 0 ? (
                                  <p className="text-sm text-gray-600">
                                    No quiz questions yet.
                                  </p>
                                ) : (
                                  <ol className="space-y-3">
                                    {lessonQuestions.map((question) => {
                                      const correctIndex =
                                        correctIndexByQuestion.get(question.id);

                                      return (
                                        <li
                                          key={question.id}
                                          className="rounded-lg border border-gray-200 bg-usted-cream p-4"
                                        >
                                          <p className="font-medium text-gray-900">
                                            {question.position}.{" "}
                                            {question.prompt}
                                          </p>
                                          <ul className="mt-3 space-y-2">
                                            {question.options.map(
                                              (option, optionIndex) => {
                                                const isCorrect =
                                                  optionIndex === correctIndex;

                                                return (
                                                  <li
                                                    key={`${question.id}-${optionIndex}`}
                                                    className={`flex min-h-9 items-center gap-2 text-sm text-gray-700 ${
                                                      isCorrect
                                                        ? "font-bold text-green-800"
                                                        : ""
                                                    }`}
                                                  >
                                                    <span
                                                      className="w-5 shrink-0"
                                                      aria-hidden="true"
                                                    >
                                                      {isCorrect ? "✓" : ""}
                                                    </span>
                                                    {option}
                                                  </li>
                                                );
                                              },
                                            )}
                                          </ul>
                                          <DeleteQuestionButton
                                            questionId={question.id}
                                            courseId={courseId}
                                          />
                                        </li>
                                      );
                                    })}
                                  </ol>
                                )}

                                <AiQuizGenerator
                                  lessonId={lesson.id}
                                  courseId={courseId}
                                />

                                {lessonQuestions.length >= 10 ? (
                                  <p className="text-sm font-medium text-gray-600">
                                    Maximum of 10 questions reached
                                  </p>
                                ) : (
                                  <AddQuestionForm
                                    lessonId={lesson.id}
                                    courseId={courseId}
                                  />
                                )}
                              </div>
                            </details>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  <div className="mt-5 border-t border-gray-200 pt-5">
                    <AddLessonForm
                      moduleId={module.id}
                      courseId={courseId}
                    />
                  </div>
                </article>
              );
            })
          )}

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900">Add a module</h2>
            <AddModuleForm courseId={courseId} />
          </section>
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Course details
            </h2>
            <CourseEditForm
              courseId={courseId}
              title={course.title}
              description={course.description ?? ""}
            />
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Publishing
            </h2>
            <CoursePublishForm
              courseId={courseId}
              isPublished={course.is_published}
            />
          </section>

          <section className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-lg font-semibold text-red-800">
              Delete course
            </h2>
            <p className="mb-4 text-sm text-gray-600">
              Deleting this course also removes its modules and lessons.
            </p>
            <DeleteCourseForm courseId={courseId} />
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function CoursePage({ params }: CoursePageProps) {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-10 sm:py-14">
      <Suspense
        fallback={
          <p className="mx-auto max-w-5xl rounded-lg bg-white p-6 text-gray-600">
            Loading course...
          </p>
        }
      >
        <CourseContent params={params} />
      </Suspense>
    </main>
  );
}
