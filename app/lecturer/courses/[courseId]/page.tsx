import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import {
  buttonStyles,
  Card,
  EmptyState,
  PageHeader,
  PageSkeleton,
  StatusPill,
} from "@/src/components/ui/ui";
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

  const totalQuestions = quizQuestions.length;
  const checklist = [
    { done: modules.length > 0, text: "At least one module" },
    { done: lessons.length > 0, text: "At least one lesson" },
    { done: Boolean(course.description?.trim()), text: "A course description" },
    { done: totalQuestions > 0, text: "A quiz to practise with (optional)" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Course editor"
        title={course.title}
        back={{ href: "/lecturer", label: "My courses" }}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <StatusPill tone={course.is_published ? "green" : "amber"}>
              {course.is_published ? "Published" : "Draft · only you can see it"}
            </StatusPill>
            <span>
              {modules.length} {modules.length === 1 ? "module" : "modules"} ·{" "}
              {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"} ·{" "}
              {totalQuestions} quiz {totalQuestions === 1 ? "question" : "questions"}
            </span>
          </span>
        }
        actions={
          <>
            <Link
              href={`/lecturer/courses/${courseId}/assignments`}
              className={buttonStyles.secondary}
            >
              <Icon name="clipboard" className="h-4 w-4" />
              Assignments
            </Link>
            <Link
              href={`/lecturer/courses/${courseId}/students`}
              className={buttonStyles.secondary}
            >
              <Icon name="users" className="h-4 w-4" />
              Students
            </Link>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-labelledby="outline-heading" className="space-y-4">
          <h2 id="outline-heading" className="text-lg font-bold text-usted-charcoal">
            Course outline
          </h2>

          {modules.length === 0 && (
            <Card as="div">
              <EmptyState
                icon="layers"
                title="No modules yet"
                description="Modules are the chapters of your course. Add the first one below, then put lessons inside it."
              />
            </Card>
          )}

          {modules.map((module, moduleIndex) => {
            const moduleLessons = lessons.filter(
              (lesson) => lesson.module_id === module.id,
            );

            return (
              <Card key={module.id} as="article" aria-labelledby={`module-${module.id}`}>
                <header className="flex items-start justify-between gap-3 border-b border-stone-100 px-5 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-usted-burgundy/10 text-sm font-bold text-usted-burgundy">
                      {moduleIndex + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                        Module {moduleIndex + 1} · {moduleLessons.length}{" "}
                        {moduleLessons.length === 1 ? "lesson" : "lessons"}
                      </p>
                      <h3
                        id={`module-${module.id}`}
                        className="wrap-break-word text-base font-bold text-usted-charcoal"
                      >
                        {module.title}
                      </h3>
                    </div>
                  </div>
                  <DeleteModuleForm moduleId={module.id} courseId={courseId} />
                </header>

                {moduleLessons.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-stone-600">
                    No lessons yet. Add one below.
                  </p>
                ) : (
                  <ol className="divide-y divide-stone-100">
                    {moduleLessons.map((lesson, lessonIndex) => {
                      const lessonQuestions = questionsByLesson.get(lesson.id) ?? [];

                      return (
                        <li key={lesson.id} className="px-5 py-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-bold text-stone-600">
                                {lessonIndex + 1}
                              </span>
                              <div className="min-w-0">
                                <h4 className="wrap-break-word font-semibold text-usted-charcoal">
                                  {lesson.title}
                                </h4>
                                <p className="mt-1 flex flex-wrap gap-1.5">
                                  {lesson.video_url && (
                                    <StatusPill tone="stone">Video</StatusPill>
                                  )}
                                  {lesson.content?.trim() && (
                                    <StatusPill tone="stone">Notes</StatusPill>
                                  )}
                                  <StatusPill tone={lessonQuestions.length > 0 ? "green" : "amber"}>
                                    {lessonQuestions.length > 0
                                      ? `Quiz · ${lessonQuestions.length}`
                                      : "No quiz"}
                                  </StatusPill>
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <details className="group/edit relative">
                                <summary className={`${buttonStyles.ghost} min-h-9 cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                                  <Icon name="pencil" className="h-4 w-4" />
                                  Edit
                                </summary>
                                <div className="absolute right-0 z-20 mt-2 w-[min(28rem,calc(100vw-3rem))] rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
                                  <UpdateLessonForm
                                    lessonId={lesson.id}
                                    courseId={courseId}
                                    title={lesson.title}
                                    content={lesson.content ?? ""}
                                    videoUrl={lesson.video_url ?? ""}
                                  />
                                </div>
                              </details>
                              <DeleteLessonForm lessonId={lesson.id} courseId={courseId} />
                            </div>
                          </div>

                          <details className="group/quiz mt-3 rounded-xl border border-stone-200 open:bg-stone-50/60">
                            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy [&::-webkit-details-marker]:hidden">
                              <span className="flex items-center gap-2">
                                <Icon name="sparkles" className="h-4 w-4 text-usted-burgundy" />
                                Quiz questions ({lessonQuestions.length}/10)
                              </span>
                              <Icon
                                name="chevronRight"
                                className="h-4 w-4 text-stone-400 motion-safe:transition-transform group-open/quiz:rotate-90"
                              />
                            </summary>
                            <div className="space-y-4 px-3 pb-4">
                              {lessonQuestions.length === 0 ? (
                                <p className="text-sm text-stone-600">
                                  No questions yet. Write one below or let AI draft some.
                                </p>
                              ) : (
                                <ol className="space-y-3">
                                  {lessonQuestions.map((question, questionIndex) => {
                                    const correctIndex = correctIndexByQuestion.get(question.id);

                                    return (
                                      <li
                                        key={question.id}
                                        className="rounded-xl border border-stone-200 bg-white p-4"
                                      >
                                        <div className="flex items-start justify-between gap-3">
                                          <p className="font-medium text-usted-charcoal">
                                            {questionIndex + 1}. {question.prompt}
                                          </p>
                                          <DeleteQuestionButton
                                            questionId={question.id}
                                            courseId={courseId}
                                          />
                                        </div>
                                        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                                          {question.options.map((option, optionIndex) => {
                                            const isCorrect = optionIndex === correctIndex;
                                            return (
                                              <li
                                                key={`${question.id}-${optionIndex}`}
                                                className={`flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                                                  isCorrect
                                                    ? "bg-emerald-50 font-semibold text-emerald-800 ring-1 ring-emerald-200"
                                                    : "bg-stone-50 text-stone-700"
                                                }`}
                                              >
                                                {isCorrect ? (
                                                  <Icon name="check" className="h-4 w-4" label="Correct answer" />
                                                ) : (
                                                  <span className="w-4" aria-hidden="true" />
                                                )}
                                                {option}
                                              </li>
                                            );
                                          })}
                                        </ul>
                                      </li>
                                    );
                                  })}
                                </ol>
                              )}

                              <AiQuizGenerator lessonId={lesson.id} courseId={courseId} />

                              {lessonQuestions.length >= 10 ? (
                                <p className="text-sm font-medium text-stone-600">
                                  This lesson has the maximum of 10 questions.
                                </p>
                              ) : (
                                <AddQuestionForm lessonId={lesson.id} courseId={courseId} />
                              )}
                            </div>
                          </details>
                        </li>
                      );
                    })}
                  </ol>
                )}

                <details className="group/add border-t border-stone-100">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-5 text-sm font-semibold text-usted-burgundy hover:bg-usted-burgundy/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-usted-burgundy [&::-webkit-details-marker]:hidden">
                    <Icon name="plus" className="h-4 w-4 motion-safe:transition-transform group-open/add:rotate-45" />
                    Add a lesson to this module
                  </summary>
                  <div className="px-5 pb-5">
                    <AddLessonForm moduleId={module.id} courseId={courseId} />
                  </div>
                </details>
              </Card>
            );
          })}

          <section
            aria-labelledby="add-module-heading"
            className="rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 p-5"
          >
            <h2 id="add-module-heading" className="flex items-center gap-2 font-bold text-usted-charcoal">
              <Icon name="layers" className="h-5 w-5 text-usted-burgundy" />
              Add a module
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Group related lessons together, like a chapter in a book.
            </p>
            <AddModuleForm courseId={courseId} />
          </section>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-10">
          <Card aria-labelledby="publish-heading" className="p-5">
            <h2 id="publish-heading" className="font-bold text-usted-charcoal">
              Publishing
            </h2>
            <ul className="mt-3 space-y-2">
              {checklist.map((item) => (
                <li key={item.text} className="flex items-center gap-2 text-sm">
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full ${
                      item.done ? "bg-emerald-600 text-white" : "border border-stone-300 text-transparent"
                    }`}
                  >
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                  <span className={item.done ? "text-stone-700" : "text-stone-500"}>
                    {item.text}
                    <span className="sr-only">{item.done ? " (done)" : " (not yet)"}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <CoursePublishForm courseId={courseId} isPublished={course.is_published} />
            </div>
          </Card>

          <Card aria-labelledby="details-heading" className="p-5">
            <h2 id="details-heading" className="mb-3 font-bold text-usted-charcoal">
              Course details
            </h2>
            <CourseEditForm
              courseId={courseId}
              title={course.title}
              description={course.description ?? ""}
            />
          </Card>

          <section
            aria-labelledby="danger-heading"
            className="rounded-2xl border border-red-200 bg-red-50/40 p-5"
          >
            <h2 id="danger-heading" className="font-bold text-red-800">
              Danger zone
            </h2>
            <p className="mt-1 mb-3 text-sm text-stone-600">
              Deleting removes every module, lesson and quiz in this course.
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
    <Suspense fallback={<PageSkeleton label="Loading the course editor" />}>
      <CourseContent params={params} />
    </Suspense>
  );
}
