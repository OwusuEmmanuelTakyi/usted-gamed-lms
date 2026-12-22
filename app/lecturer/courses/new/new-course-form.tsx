"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createCourse } from "@/app/lecturer/actions";
import { Icon } from "@/src/components/ui/icons";
import {
  buttonStyles,
  Card,
  FormMessage,
  inputStyles,
} from "@/src/components/ui/ui";

const TITLE_MAX = 120;
const DESCRIPTION_MAX = 1000;

// Keep course creation validation and submission on the server.
export default function NewCourseForm() {
  const [state, formAction, pending] = useActionState(createCourse, null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  return (
    <Card as="div">
      <form action={formAction} aria-busy={pending} className="space-y-5 p-5 sm:p-6">
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label htmlFor="title" className="text-sm font-semibold text-usted-charcoal">
              Course title
            </label>
            <span className="text-xs tabular-nums text-stone-500">
              {title.length}/{TITLE_MAX}
            </span>
          </div>
          <input
            id="title"
            name="title"
            type="text"
            minLength={3}
            maxLength={TITLE_MAX}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={pending}
            placeholder="e.g. Introduction to Web Development"
            className={inputStyles}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label htmlFor="description" className="text-sm font-semibold text-usted-charcoal">
              Description <span className="font-normal text-stone-500">(optional)</span>
            </label>
            <span className="text-xs tabular-nums text-stone-500">
              {description.length}/{DESCRIPTION_MAX}
            </span>
          </div>
          <textarea
            id="description"
            name="description"
            rows={5}
            maxLength={DESCRIPTION_MAX}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={pending}
            placeholder="What will students learn, and who is it for?"
            aria-describedby="description-hint"
            className={`${inputStyles} resize-y`}
          />
          <p id="description-hint" className="mt-1.5 text-xs text-stone-500">
            Students see this in the course catalogue before they enrol.
          </p>
        </div>

        <FormMessage error={state?.error} />

        <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-5 sm:flex-row sm:justify-end">
          <Link href="/lecturer" className={buttonStyles.ghost}>
            Cancel
          </Link>
          <button type="submit" disabled={pending} className={buttonStyles.primary}>
            <Icon name="plus" className="h-4 w-4" />
            {pending ? "Creating course…" : "Create course"}
          </button>
        </div>
      </form>
    </Card>
  );
}
