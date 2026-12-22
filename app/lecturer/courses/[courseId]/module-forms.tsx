"use client";

import { useActionState } from "react";
import { addModule, deleteModule } from "@/app/lecturer/actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage, inputStyles } from "@/src/components/ui/ui";

export function AddModuleForm({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState(addModule, null);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="courseId" value={courseId} />
      <div>
        <label
          htmlFor="module-title"
          className="mb-1.5 block text-sm font-medium text-stone-700"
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
          className={inputStyles}
        />
      </div>
      <FormMessage error={state?.error} success={state?.success} />
      <button
        type="submit"
        disabled={pending}
        className={buttonStyles.primary}
      >
        {pending ? "Adding…" : "Add module"}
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
    <details className="relative">
      <summary className={`${buttonStyles.danger} min-h-9 cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <Icon name="trash" className="h-4 w-4" />
        Delete
      </summary>
      <form
        action={formAction}
        className="absolute right-0 z-20 mt-2 w-64 space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-left shadow-lg"
      >
        <input type="hidden" name="moduleId" value={moduleId} />
        <input type="hidden" name="courseId" value={courseId} />
        <p className="text-sm font-medium text-usted-charcoal">
          Delete this module and all its lessons? This can&apos;t be undone.
        </p>
        <FormMessage error={state?.error} success={state?.success} />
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
