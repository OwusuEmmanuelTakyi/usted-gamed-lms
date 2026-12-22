"use client";

import { useActionState } from "react";
import { startConversation } from "@/app/messages/actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage } from "@/src/components/ui/ui";

export default function StartChatButton({
  courseId,
  studentId,
  label,
  variant = "secondary",
  className = "",
}: {
  courseId: string;
  studentId?: string;
  label: string;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(startConversation, null);

  return (
    <form action={formAction} className={`space-y-2 ${className}`}>
      <input type="hidden" name="courseId" value={courseId} />
      {studentId && <input type="hidden" name="studentId" value={studentId} />}
      <button
        type="submit"
        disabled={pending}
        className={`${buttonStyles[variant]} w-full`}
      >
        <Icon name="message" className="h-4 w-4" />
        {pending ? "Opening chat…" : label}
      </button>
      <FormMessage error={state?.error} />
    </form>
  );
}
