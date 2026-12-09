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
    <main className="min-h-screen bg-usted-cream px-4 py-8 pb-28 sm:py-12 sm:pb-28">
      <article className="mx-auto max-w-3xl">
        <Link
          href={`/courses/${courseId}`}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-usted-burgundy underline decoration-usted-burgundy/30 underline-offset-4 transition-colors hover:text-usted-burgundy-deep"
        >
          <span aria-hidden="true">←</span>
          {course.title}
        </Link>

        <header className="mt-4 overflow-hidden rounded-3xl border border-usted-burgundy/10 bg-white shadow-sm">
          <div className="h-2 bg-gradient-to-r from-usted-burgundy via-usted-burgundy to-usted-gold" />
          <div className="p-6 sm:p-8">
            <p className="inline-flex rounded-full bg-usted-cream px-3 py-1 text-sm font-bold text-usted-burgundy">
              {courseModule.title}
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
            {lesson.title}
            </h1>
            <p className="mt-3 max-w-2xl leading-7 text-gray-600">
              Take your time with this lesson. Read, reflect, and ask for help
              whenever you need it.
            </p>
          </div>
        </header>

        {youtubeVideoId && (
          <div className="relative mt-6 aspect-video overflow-hidden rounded-3xl bg-black shadow-lg ring-1 ring-black/10">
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
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-usted-burgundy/20 bg-white px-5 py-3 font-bold text-usted-burgundy shadow-sm transition-colors hover:bg-usted-cream"
            >
              Watch lesson video <span aria-hidden="true">↗</span>
            </a>
          </p>
        )}

        <section className="mt-6 rounded-3xl border border-usted-burgundy/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-usted-cream text-xl">
              📖
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-usted-burgundy">
                Learn at your pace
              </p>
              <h2 className="mt-0.5 text-xl font-bold text-usted-charcoal">
                Lesson notes
              </h2>
            </div>
          </div>
          <div className="mt-5 whitespace-pre-wrap leading-8 text-gray-700">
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
              className="flex min-h-14 items-center rounded-xl border border-gray-300 bg-white px-4 py-3 font-medium text-usted-burgundy hover:bg-usted-cream"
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
              className="flex min-h-14 items-center justify-end rounded-xl border border-gray-300 bg-white px-4 py-3 text-right font-medium text-usted-burgundy hover:bg-usted-cream"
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
          <main className="min-h-screen bg-usted-cream px-4 py-8 pb-28 sm:py-12 sm:pb-28">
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
