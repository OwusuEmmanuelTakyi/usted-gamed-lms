"use client";

import { useActionState } from "react";
import { setCoursePublished } from "@/app/admin/actions";
import { buttonStyles, FormMessage } from "@/src/components/ui/ui";

type PublishButtonProps = {
  courseId: string;
  courseTitle: string;
  isPublished: boolean;
};

export default function PublishButton({
  courseId,
  courseTitle,
  isPublished,
}: PublishButtonProps) {
  const [state, formAction, pending] = useActionState(setCoursePublished, null);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        // Unpublishing hides the course from enrolled students: confirm first.
        if (
          isPublished &&
          !window.confirm(
            `Unpublish "${courseTitle}"? Students will no longer be able to open it.`,
          )
        ) {
          event.preventDefault();
        }
      }}
      className="space-y-2"
    >
      <input type="hidden" name="courseId" value={courseId} />
      <input
        type="hidden"
        name="publish"
        value={isPublished ? "false" : "true"}
      />
      <button
        type="submit"
        disabled={pending}
        className={`${isPublished ? buttonStyles.secondary : buttonStyles.primary} w-full`}
      >
        {pending ? "Saving…" : isPublished ? "Unpublish" : "Publish"}
      </button>
      <FormMessage error={state?.error} />
    </form>
  );
}
