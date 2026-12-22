"use client";

import { useActionState } from "react";
import { deleteCourse } from "@/app/lecturer/actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage } from "@/src/components/ui/ui";

export default function DeleteCourseForm({
  courseId,
}: {
  courseId: string;
}) {
  const [state, formAction, pending] = useActionState(deleteCourse, null);

  return (
    <details>
      <summary className={`${buttonStyles.danger} min-h-9 cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Icon name="trash" className="h-4 w-4" />
        Delete
      </summary>
      <form action={formAction} className="mt-3 space-y-3">
        <input type="hidden" name="courseId" value={courseId} />
        <p className="text-sm text-red-800">
          This cannot be undone. The course content will also be deleted.
        </p>
        <FormMessage error={state?.error} />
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
