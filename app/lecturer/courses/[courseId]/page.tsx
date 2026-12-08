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

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/lecturer"
            className="text-sm font-medium text-blue-700 underline"
          >
            Back to my courses
          </Link>
          <h1 className="mt-3 text-3xl font-bold text-gray-900">
            {course.title}
          </h1>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            course.is_published
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          {course.is_published ? "Published" : "Draft"}
        </span>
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
                      {moduleLessons.map((lesson) => (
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
                                <summary className="cursor-pointer text-sm font-medium text-blue-700 underline">
                                  Edit
                                </summary>
                                <div className="mt-3 w-full min-w-64 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:min-w-80">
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
                        </li>
                      ))}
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
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-14">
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
