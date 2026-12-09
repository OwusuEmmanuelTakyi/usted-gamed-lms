"use client";

import { useActionState } from "react";
import { addModule, deleteModule } from "@/app/lecturer/actions";

export function AddModuleForm({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState(addModule, null);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="courseId" value={courseId} />
      <div>
        <label
          htmlFor="module-title"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Module title
        </label>
        <input
          id="module-title"
          name="title"
          type="text"
          minLength={2}
          maxLength={120}
          required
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
        {pending ? "Adding..." : "Add module"}
      </button>
    </form>
  );
}

export function DeleteModuleForm({
  moduleId,
  courseId,
}: {
  moduleId: string;
  courseId: string;
}) {
  const [state, formAction, pending] = useActionState(deleteModule, null);

  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium text-red-700 underline">
        Delete
      </summary>
      <form action={formAction} className="mt-3 space-y-2">
        <input type="hidden" name="moduleId" value={moduleId} />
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
