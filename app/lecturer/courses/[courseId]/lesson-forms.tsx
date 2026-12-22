"use client";

import { useActionState } from "react";
import {
  addLesson,
  deleteLesson,
  updateLesson,
} from "@/app/lecturer/actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage, inputStyles } from "@/src/components/ui/ui";

export function AddLessonForm({
  moduleId,
  courseId,
}: {
  moduleId: string;
  courseId: string;
}) {
  const [state, formAction, pending] = useActionState(addLesson, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="moduleId" value={moduleId} />
      <input type="hidden" name="courseId" value={courseId} />
      <h3 className="font-medium text-stone-900">Add a lesson</h3>
      <div>
        <label
          htmlFor={`lesson-title-${moduleId}`}
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Lesson title
        </label>
        <input
          id={`lesson-title-${moduleId}`}
          name="title"
          type="text"
          minLength={2}
          maxLength={120}
          required
          className={inputStyles}
        />
      </div>
      <div>
        <label
          htmlFor={`lesson-content-${moduleId}`}
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Content <span className="font-normal">(optional)</span>
        </label>
        <textarea
          id={`lesson-content-${moduleId}`}
          name="content"
          rows={3}
          className={inputStyles}
        />
      </div>
      <div>
        <label
          htmlFor={`lesson-video-${moduleId}`}
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Video URL <span className="font-normal">(optional, HTTPS)</span>
        </label>
        <input
          id={`lesson-video-${moduleId}`}
          name="videoUrl"
          type="url"
          placeholder="https://"
          className={inputStyles}
        />
      </div>
      <FormMessage error={state?.error} success={state?.success} />
      <button
        type="submit"
        disabled={pending}
        className={buttonStyles.primary}
      >
        {pending ? "Adding…" : "Add lesson"}
      </button>
    </form>
  );
}

export function UpdateLessonForm({
  lessonId,
  courseId,
  title,
  content,
  videoUrl,
}: {
  lessonId: string;
  courseId: string;
  title: string;
  content: string;
  videoUrl: string;
}) {
  const [state, formAction, pending] = useActionState(updateLesson, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="lessonId" value={lessonId} />
      <input type="hidden" name="courseId" value={courseId} />
      <div>
        <label
          htmlFor={`edit-lesson-title-${lessonId}`}
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Lesson title
        </label>
        <input
          id={`edit-lesson-title-${lessonId}`}
          name="title"
          type="text"
          defaultValue={title}
          minLength={2}
          maxLength={120}
          required
          className={inputStyles}
        />
      </div>
      <div>
        <label
          htmlFor={`edit-lesson-content-${lessonId}`}
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Content
        </label>
        <textarea
          id={`edit-lesson-content-${lessonId}`}
          name="content"
          defaultValue={content}
          rows={4}
          className={inputStyles}
        />
      </div>
      <div>
        <label
          htmlFor={`edit-lesson-video-${lessonId}`}
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Video URL <span className="font-normal">(optional, HTTPS)</span>
        </label>
        <input
          id={`edit-lesson-video-${lessonId}`}
          name="videoUrl"
          type="url"
          defaultValue={videoUrl}
          placeholder="https://"
          className={inputStyles}
        />
      </div>
      <FormMessage error={state?.error} success={state?.success} />
      <button
        type="submit"
        disabled={pending}
        className={buttonStyles.primary}
      >
        {pending ? "Saving…" : "Save lesson"}
      </button>
    </form>
  );
}

export function DeleteLessonForm({
  lessonId,
  courseId,
}: {
  lessonId: string;
  courseId: string;
}) {
  const [state, formAction, pending] = useActionState(deleteLesson, null);

  return (
    <details className="relative">
      <summary className={`${buttonStyles.danger} min-h-9 cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Icon name="trash" className="h-4 w-4" />
        Delete
      </summary>
      <form
        action={formAction}
        className="absolute right-0 z-20 mt-2 w-64 space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-lg"
      >
        <input type="hidden" name="lessonId" value={lessonId} />
        <input type="hidden" name="courseId" value={courseId} />
        <p className="text-sm font-medium text-usted-charcoal">
          Delete this lesson and its quiz? This can&apos;t be undone.
        </p>
        <FormMessage error={state?.error} success={state?.success} />
        <button
          type="submit"
          disabled={pending}
          className={buttonStyles.dangerSolid}
        >
          {pending ? "Deleting…" : "Yes, delete"}
        </button>
      </form>
    </details>
  );
}
