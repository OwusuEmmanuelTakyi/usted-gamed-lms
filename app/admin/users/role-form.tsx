"use client";

import { useActionState, useState } from "react";
import { changeUserRole } from "@/app/admin/actions";
import { Icon, type IconName } from "@/src/components/ui/icons";
import {
  buttonStyles,
  FormMessage,
  type UserRole,
} from "@/src/components/ui/ui";

type RoleFormProps = {
  userId: string;
  userName: string;
  currentRole: UserRole;
};

const roles: { value: UserRole; label: string; hint: string; icon: IconName }[] = [
  { value: "student", label: "Student", hint: "Takes courses", icon: "graduation" },
  { value: "lecturer", label: "Lecturer", hint: "Builds and teaches courses", icon: "book" },
  { value: "admin", label: "Admin", hint: "Manages everything", icon: "shield" },
];

export default function RoleForm({
  userId,
  userName,
  currentRole,
}: RoleFormProps) {
  const [state, formAction, pending] = useActionState(changeUserRole, null);
  const [selected, setSelected] = useState<UserRole>(currentRole);
  const changed = selected !== currentRole;

  return (
    <form
      action={formAction}
      aria-busy={pending}
      onSubmit={(event) => {
        // Granting or removing admin access is high-impact: ask first.
        const message =
          selected === "admin"
            ? `Make ${userName} an admin? They will be able to manage every user and course.`
            : currentRole === "admin"
              ? `Remove admin access from ${userName}?`
              : null;
        if (message && !window.confirm(message)) {
          event.preventDefault();
        }
      }}
      className="space-y-3"
    >
      <input type="hidden" name="userId" value={userId} />
      <fieldset>
        <legend className="sr-only">Role for {userName}</legend>
        <div className="space-y-2">
          {roles.map((role) => {
            const isSelected = selected === role.value;
            return (
              <label
                key={role.value}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 motion-safe:transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-usted-burgundy ${
                  isSelected
                    ? "border-usted-burgundy bg-usted-burgundy/[0.04] ring-1 ring-usted-burgundy"
                    : "border-stone-200 hover:border-usted-burgundy/40"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={role.value}
                  checked={isSelected}
                  onChange={() => setSelected(role.value)}
                  disabled={pending}
                  className="sr-only"
                />
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg ${
                    isSelected ? "bg-usted-burgundy text-white" : "bg-stone-100 text-stone-600"
                  }`}
                >
                  <Icon name={role.icon} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-usted-charcoal">
                    {role.label}
                    {role.value === currentRole && (
                      <span className="ml-1.5 text-xs font-medium text-stone-500">
                        (current)
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-stone-500">{role.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending || !changed}
        className={`${buttonStyles.primary} w-full`}
      >
        {pending ? "Saving…" : changed ? `Change to ${selected}` : "No changes"}
      </button>
      <FormMessage error={state?.error} success={state?.success} />
    </form>
  );
}
