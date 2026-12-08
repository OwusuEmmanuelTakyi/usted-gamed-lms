"use client";

import { useActionState } from "react";
import { changeUserRole } from "@/app/admin/actions";

type UserRole = "student" | "lecturer" | "admin";

type RoleFormProps = {
  userId: string;
  userName: string;
  currentRole: UserRole;
};

export default function RoleForm({
  userId,
  userName,
  currentRole,
}: RoleFormProps) {
  const [state, formAction, pending] = useActionState(changeUserRole, null);
  const roleSelectId = `role-${userId}`;

  return (
    <form
      action={formAction}
      aria-busy={pending}
      className="flex flex-col gap-2 sm:min-w-64 sm:flex-row sm:items-end"
    >
      <input type="hidden" name="userId" value={userId} />
      <div className="flex-1">
        <label
          htmlFor={roleSelectId}
          className="mb-1 block text-xs font-semibold text-gray-600"
        >
          Change role for {userName}
        </label>
        <select
          id={roleSelectId}
          name="role"
          defaultValue={currentRole}
          disabled={pending}
          className="min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus-visible:border-usted-burgundy focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-usted-burgundy/10 disabled:opacity-60"
        >
          <option value="student">Student</option>
          <option value="lecturer">Lecturer</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-xl bg-usted-burgundy px-4 py-2 text-sm font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save"}
      </button>
      {state?.error && (
        <p
          role="alert"
          className="basis-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {state.error}
        </p>
      )}
      {state?.success && (
        <p
          role="status"
          className="basis-full rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          {state.success}
        </p>
      )}
    </form>
  );
}
