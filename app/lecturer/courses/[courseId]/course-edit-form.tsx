"use client";

import { useActionState } from "react";
import { updateCourse } from "@/app/lecturer/actions";
import { buttonStyles, FormMessage, inputStyles } from "@/src/components/ui/ui";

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
          className="mb-1.5 block text-sm font-medium text-stone-700"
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
          className={inputStyles}
        />
      </div>
      <div>
        <label
          htmlFor="course-description"
          className="mb-1.5 block text-sm font-medium text-stone-700"
        >
          Description
        </label>
        <textarea
          id="course-description"
          name="description"
          defaultValue={description}
          rows={4}
          maxLength={1000}
          className={inputStyles}
        />
      </div>
      <FormMessage error={state?.error} success={state?.success} />
      <button
        type="submit"
        disabled={pending}
        className={`${buttonStyles.primary} w-full`}
      >
        {pending ? "Saving…" : "Save details"}
      </button>
    </form>
  );
}
