"use client";

import { useActionState } from "react";
import { reassignCourse } from "@/app/admin/actions";
import { Icon } from "@/src/components/ui/icons";
import {
  buttonStyles,
  FormMessage,
  inputStyles,
} from "@/src/components/ui/ui";

type LecturerOption = {
  id: string;
  full_name: string | null;
  email: string | null;
};

type ReassignFormProps = {
  courseId: string;
  currentLecturerId: string;
  lecturers: LecturerOption[];
};

export default function ReassignForm({
  courseId,
  currentLecturerId,
  lecturers,
}: ReassignFormProps) {
  const [state, formAction, pending] = useActionState(reassignCourse, null);

  return (
    <details className="group rounded-xl border border-stone-200 open:bg-stone-50/60">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy [&::-webkit-details-marker]:hidden">
        Change lecturer
        <Icon
          name="chevronRight"
          className="h-4 w-4 text-stone-400 motion-safe:transition-transform group-open:rotate-90"
        />
      </summary>
      <form action={formAction} className="space-y-3 px-3 pb-3">
        <input type="hidden" name="courseId" value={courseId} />
        <label
          htmlFor={`lecturer-${courseId}`}
          className="block text-xs font-medium text-stone-600"
        >
          Choose a lecturer or admin
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            id={`lecturer-${courseId}`}
            name="lecturerId"
            defaultValue={currentLecturerId}
            disabled={pending}
            className={inputStyles}
          >
            {lecturers.map((lecturer) => (
              <option key={lecturer.id} value={lecturer.id}>
                {lecturer.full_name?.trim() || "Unnamed user"}
                {lecturer.email ? ` · ${lecturer.email}` : ""}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={pending || lecturers.length === 0}
            className={`${buttonStyles.primary} shrink-0`}
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
        <FormMessage error={state?.error} success={state?.success} />
      </form>
    </details>
  );
}
