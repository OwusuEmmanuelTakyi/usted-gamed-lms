import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import CompleteButton from "./complete-button";
import Quiz from "./quiz";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import { getYouTubeVideoId, isHttpsUrl } from "@/src/lib/video";
import StudentNav from "@/src/components/StudentNav";
import AiTutor from "./ai-tutor";

type LessonPageProps = {
  params: Promise<{ courseId: string; lessonId: string }>;
};

async function LessonContent({ params }: LessonPageProps) {
  const { courseId, lessonId } = await params;
  const user = await requireRole(["student"]);
  const supabase = await createClient();

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, title")
    .eq("id", courseId)
    .maybeSingle();

  if (courseError) {
    throw new Error("Could not load this course. Please try again.");
  }
  if (!course) {
    notFound();
  }

  const { data: enrollment, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("id")
    .eq("student_id", user.userId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (enrollmentError) {
    throw new Error("Could not check your enrolment. Please try again.");
  }
  if (!enrollment) {
    redirect(`/courses/${courseId}`);
  }

  const { data: modules, error: modulesError } = await supabase
    .from("modules")
    .select("id, title, position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });

  if (modulesError) {
    throw new Error("Could not load the course outline. Please try again.");
  }
  if (modules.length === 0) {
    notFound();
  }

  const { data: lessons, error: lessonsError } = await supabase
    .from("lessons")
    .select("id, module_id, title, content, video_url, position")
    .in(
      "module_id",
      modules.map((module) => module.id),
    )
    .order("position", { ascending: true });

  if (lessonsError) {
    throw new Error("Could not load the course lessons. Please try again.");
  }

  const lessonsByModule = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const moduleLessons = lessonsByModule.get(lesson.module_id) ?? [];
    moduleLessons.push(lesson);
    lessonsByModule.set(lesson.module_id, moduleLessons);
  }

  const orderedLessons = modules.flatMap((module) =>
    (lessonsByModule.get(module.id) ?? []).sort(
      (first, second) => first.position - second.position,
    ),
  );
  const lessonIndex = orderedLessons.findIndex(
    (lesson) => lesson.id === lessonId,
  );

  if (lessonIndex === -1) {
    notFound();
  }

  const lesson = orderedLessons[lessonIndex];
  const courseModule = modules.find((item) => item.id === lesson.module_id);
  if (!courseModule) {
    notFound();
  }

  const { data: progress, error: progressError } = await supabase
    .from("lesson_progress")
    .select("id")
    .eq("student_id", user.userId)
    .eq("lesson_id", lessonId)
    .maybeSingle();

  if (progressError) {
    throw new Error("Could not load your lesson progress. Please try again.");
  }

  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("id, prompt, options")
    .eq("lesson_id", lessonId)
    .order("position", { ascending: true });

  if (questionsError) {
    throw new Error("Could not load this lesson's quiz. Please try again.");
  }

  let bestScore: number | null = null;
  if (questions.length > 0) {
    const { data: bestAttempt, error: attemptsError } = await supabase
      .from("quiz_attempts")
      .select("score, total")
      .eq("student_id", user.userId)
      .eq("lesson_id", lessonId)
      .eq("total", questions.length)
      .order("score", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (attemptsError) {
      throw new Error("Could not load your quiz results. Please try again.");
    }

    bestScore = bestAttempt?.score ?? null;
  }

  const videoUrl = lesson.video_url?.trim() ?? "";
  const youtubeVideoId = videoUrl ? getYouTubeVideoId(videoUrl) : null;
  const externalVideoUrl =
    videoUrl && !youtubeVideoId && isHttpsUrl(videoUrl) ? videoUrl : null;
  const previousLesson = orderedLessons[lessonIndex - 1];
  const nextLesson = orderedLessons[lessonIndex + 1];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 pb-28 sm:py-12 sm:pb-28">
      <article className="mx-auto max-w-3xl">
        <Link
          href={`/courses/${courseId}`}
          className="inline-flex min-h-11 items-center font-medium text-blue-700 underline"
        >
          {course.title}
        </Link>

        <header className="mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-medium text-gray-600">
            {courseModule.title}
          </p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {lesson.title}
          </h1>
        </header>

        {youtubeVideoId && (
          <div className="relative mt-6 aspect-video overflow-hidden rounded-xl bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}`}
              title={`Video for ${lesson.title}`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        )}

        {externalVideoUrl && (
          <p className="mt-6">
            <a
              href={externalVideoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center rounded-lg border border-gray-300 bg-white px-5 py-3 font-semibold text-blue-700 hover:bg-gray-50"
            >
              Open video
            </a>
          </p>
        )}

        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-gray-900">Lesson content</h2>
          <div className="mt-4 whitespace-pre-wrap leading-7 text-gray-700">
            {lesson.content || "No written content for this lesson yet."}
          </div>
        </section>

        <AiTutor lessonId={lessonId} />

        {questions.length > 0 && (
          <Quiz
            courseId={courseId}
            lessonId={lessonId}
            questions={questions}
            bestScore={bestScore}
          />
        )}

        <div className="mt-6">
          <CompleteButton
            courseId={courseId}
            lessonId={lessonId}
            alreadyCompleted={Boolean(progress)}
            nextLessonHref={
              nextLesson
                ? `/courses/${courseId}/lessons/${nextLesson.id}`
                : null
            }
          />
        </div>

        <nav
          aria-label="Lesson navigation"
          className="mt-8 grid grid-cols-2 gap-3"
        >
          {previousLesson ? (
            <Link
              href={`/courses/${courseId}/lessons/${previousLesson.id}`}
              className="flex min-h-14 items-center rounded-xl border border-gray-300 bg-white px-4 py-3 font-medium text-blue-700 hover:bg-blue-50"
            >
              <span>
                <span className="block text-xs text-gray-500">Previous</span>
                <span className="block truncate">{previousLesson.title}</span>
              </span>
            </Link>
          ) : (
            <span className="flex min-h-14 items-center rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-500">
              First lesson
            </span>
          )}
          {nextLesson ? (
            <Link
              href={`/courses/${courseId}/lessons/${nextLesson.id}`}
              className="flex min-h-14 items-center justify-end rounded-xl border border-gray-300 bg-white px-4 py-3 text-right font-medium text-blue-700 hover:bg-blue-50"
            >
              <span>
                <span className="block text-xs text-gray-500">Next</span>
                <span className="block truncate">{nextLesson.title}</span>
              </span>
            </Link>
          ) : (
            <span className="flex min-h-14 items-center justify-end rounded-xl bg-gray-100 px-4 py-3 text-right text-sm text-gray-500">
              Last lesson
            </span>
          )}
        </nav>
      </article>
    </main>
  );
}

export default function LessonPage({ params }: LessonPageProps) {
  return (
    <>
      <Suspense
        fallback={
          <main className="min-h-screen bg-gray-50 px-4 py-8 pb-28 sm:py-12 sm:pb-28">
            <p className="mx-auto max-w-3xl rounded-xl bg-white p-6 text-gray-600">
              Loading lesson...
            </p>
          </main>
        }
      >
        <LessonContent params={params} />
      </Suspense>
      <StudentNav active="courses" />
    </>
  );
}
