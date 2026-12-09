"use client";

import { useActionState } from "react";
import {
  addLesson,
  deleteLesson,
  updateLesson,
} from "@/app/lecturer/actions";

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
      <h3 className="font-medium text-gray-900">Add a lesson</h3>
      <div>
        <label
          htmlFor={`lesson-title-${moduleId}`}
          className="mb-1 block text-sm font-medium text-gray-700"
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
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      <div>
        <label
          htmlFor={`lesson-content-${moduleId}`}
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Content <span className="font-normal">(optional)</span>
        </label>
        <textarea
          id={`lesson-content-${moduleId}`}
          name="content"
          rows={3}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      <div>
        <label
          htmlFor={`lesson-video-${moduleId}`}
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Video URL <span className="font-normal">(optional, HTTPS)</span>
        </label>
        <input
          id={`lesson-video-${moduleId}`}
          name="videoUrl"
          type="url"
          placeholder="https://"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="text-sm text-green-700">
          {state.success}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-usted-burgundy px-4 py-2 font-semibold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Adding..." : "Add lesson"}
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
          className="mb-1 block text-sm font-medium text-gray-700"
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
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      <div>
        <label
          htmlFor={`edit-lesson-content-${lessonId}`}
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Content
        </label>
        <textarea
          id={`edit-lesson-content-${lessonId}`}
          name="content"
          defaultValue={content}
          rows={4}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      <div>
        <label
          htmlFor={`edit-lesson-video-${lessonId}`}
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Video URL <span className="font-normal">(optional, HTTPS)</span>
        </label>
        <input
          id={`edit-lesson-video-${lessonId}`}
          name="videoUrl"
          type="url"
          defaultValue={videoUrl}
          placeholder="https://"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="text-sm text-green-700">
          {state.success}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-usted-burgundy px-4 py-2 font-semibold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save lesson"}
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
    <details>
      <summary className="cursor-pointer text-sm font-medium text-red-700 underline">
        Delete
      </summary>
      <form action={formAction} className="mt-3 space-y-2">
        <input type="hidden" name="lessonId" value={lessonId} />
        <input type="hidden" name="courseId" value={courseId} />
        {state?.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state?.success && (
          <p role="status" className="text-sm text-green-700">
            {state.success}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Deleting..." : "Yes, delete"}
        </button>
      </form>
    </details>
  );
}
