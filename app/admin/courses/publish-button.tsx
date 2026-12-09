"use client";

import { useActionState } from "react";
import { setCoursePublished } from "@/app/admin/actions";

type PublishButtonProps = {
  courseId: string;
  isPublished: boolean;
};

export default function PublishButton({
  courseId,
  isPublished,
}: PublishButtonProps) {
  const [state, formAction, pending] = useActionState(setCoursePublished, null);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="courseId" value={courseId} />
      <input
        type="hidden"
        name="publish"
        value={isPublished ? "false" : "true"}
      />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-usted-burgundy px-4 py-2 text-sm font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving..." : isPublished ? "Unpublish" : "Publish"}
      </button>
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
    </form>
  );
}
