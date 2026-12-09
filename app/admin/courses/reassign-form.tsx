"use client";

import { useActionState } from "react";
import { reassignCourse } from "@/app/admin/actions";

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
    <details className="rounded-xl border border-gray-200 bg-white">
      <summary className="min-h-12 cursor-pointer rounded-xl px-4 py-3 text-sm font-bold text-usted-burgundy hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy">
        Change lecturer
      </summary>
      <form action={formAction} className="space-y-3 px-4 pb-4">
        <input type="hidden" name="courseId" value={courseId} />
        <label
          htmlFor={`lecturer-${courseId}`}
          className="block text-sm font-semibold text-usted-charcoal"
        >
          Choose a lecturer or admin
        </label>
        <select
          id={`lecturer-${courseId}`}
          name="lecturerId"
          defaultValue={currentLecturerId}
          disabled={pending}
          className="min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus-visible:border-usted-burgundy focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-usted-burgundy/10 disabled:opacity-60"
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
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-usted-burgundy/20 bg-white px-4 py-2 text-sm font-bold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save"}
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
    </details>
  );
}
