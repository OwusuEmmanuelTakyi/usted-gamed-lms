"use client";

import { useActionState } from "react";
import { togglePublish } from "@/app/lecturer/actions";

type CoursePublishFormProps = {
  courseId: string;
  isPublished: boolean;
};

export default function CoursePublishForm({
  courseId,
  isPublished,
}: CoursePublishFormProps) {
  const [state, formAction, pending] = useActionState(togglePublish, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="courseId" value={courseId} />
      <input
        type="hidden"
        name="publish"
        value={isPublished ? "false" : "true"}
      />
      <p className="text-sm text-gray-600">
        This course is currently{" "}
        <strong>{isPublished ? "published" : "a draft"}</strong>.
      </p>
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
        {pending
          ? "Updating..."
          : isPublished
            ? "Unpublish course"
            : "Publish course"}
      </button>
    </form>
  );
}
