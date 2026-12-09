"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createCourse } from "@/app/lecturer/actions";

// Keep course creation validation and submission on the server.
export default function NewCourseForm() {
  const [state, formAction, pending] = useActionState(createCourse, null);

  return (
    <section className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold text-gray-900">Create a course</h1>
      <p className="mt-2 text-sm text-gray-600">
        Add a title and an optional description for your course.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="title"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Course title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            minLength={3}
            maxLength={120}
            required
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Description <span className="font-normal">(optional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={1000}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:border-usted-burgundy focus:outline-none focus:ring-2 focus:ring-usted-burgundy/10"
          />
        </div>

        {state?.error && (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-usted-burgundy px-4 py-2 font-semibold text-white hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Creating course..." : "Create course"}
        </button>
      </form>

      <Link
        href="/lecturer"
        className="mt-5 inline-block text-sm font-medium text-usted-burgundy underline"
      >
        Back to my courses
      </Link>
    </section>
  );
}
