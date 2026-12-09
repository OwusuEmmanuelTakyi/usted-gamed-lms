"use client";

import { useActionState } from "react";
import { updateCourse } from "@/app/lecturer/actions";

type CourseEditFormProps = {
  courseId: string;
  title: string;
  description: string;
};

export default function CourseEditForm({
  courseId,
  title,
  description,
}: CourseEditFormProps) {
  const [state, formAction, pending] = useActionState(updateCourse, null);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="courseId" value={courseId} />
      <div>
        <label
          htmlFor="course-title"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Title
        </label>
        <input
          id="course-title"
          name="title"
          type="text"
          defaultValue={title}
          minLength={3}
          maxLength={120}
          required
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
        />
      </div>
      <div>
        <label
          htmlFor="course-description"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Description
        </label>
        <textarea
          id="course-description"
          name="description"
          defaultValue={description}
          rows={4}
          maxLength={1000}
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
        className="w-full rounded-md bg-usted-burgundy px-4 py-2 font-semibold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save details"}
      </button>
    </form>
  );
}
