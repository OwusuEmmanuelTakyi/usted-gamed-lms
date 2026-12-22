"use client";

import { useActionState } from "react";
import { togglePublish } from "@/app/lecturer/actions";
import { buttonStyles, FormMessage } from "@/src/components/ui/ui";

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
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          isPublished &&
          !window.confirm(
            "Unpublish this course? Enrolled students won't be able to open it until you publish again.",
          )
        ) {
          event.preventDefault();
        }
      }}
      className="space-y-3"
    >
      <input type="hidden" name="courseId" value={courseId} />
      <input
        type="hidden"
        name="publish"
        value={isPublished ? "false" : "true"}
      />
      <p className="text-sm text-stone-600">
        This course is currently{" "}
        <strong>{isPublished ? "published" : "a draft"}</strong>.
      </p>
      <FormMessage error={state?.error} success={state?.success} />
      <button
        type="submit"
        disabled={pending}
        className={`${isPublished ? buttonStyles.secondary : buttonStyles.primary} w-full`}
      >
        {pending
          ? "Updating…"
          : isPublished
            ? "Unpublish course"
            : "Publish course"}
      </button>
    </form>
  );
}
