"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/app/auth/actions";

// useActionState connects this form to the server signup action.
export default function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, null);

  return (
    <section className="w-full max-w-md">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
        Start learning
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
        Create an account
      </h1>
      <p className="mt-2 text-gray-600">
        Join the learning hub and start building your skills.
      </p>

      <form
        action={formAction}
        aria-busy={pending}
        className="mt-7 space-y-5"
      >
        <div>
          <label
            htmlFor="fullName"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            Full name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            minLength={2}
            required
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none motion-safe:transition-colors focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
        </div>

        <div>
          <label
            htmlFor="studentId"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            Student ID
          </label>
          <input
            id="studentId"
            name="studentId"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            minLength={4}
            maxLength={20}
            pattern="[A-Za-z0-9][A-Za-z0-9\/.\-]{3,19}"
            required
            aria-describedby="studentId-hint"
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 font-mono uppercase text-gray-900 outline-none motion-safe:transition-colors focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <p id="studentId-hint" className="mt-2 text-xs text-gray-600">
            The ID on your student card. You can log in with it or your email.
          </p>
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none motion-safe:transition-colors focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            aria-describedby="password-hint"
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none motion-safe:transition-colors focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <p id="password-hint" className="mt-2 text-xs text-gray-600">
            Use at least 8 characters.
          </p>
        </div>

        {state?.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {state.error}
          </p>
        )}
        {state?.message && (
          <p
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="min-h-12 w-full rounded-xl bg-usted-burgundy px-4 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Creating account..." : "Sign up"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-700">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-bold text-usted-burgundy underline decoration-usted-burgundy/40 underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep"
        >
          Log in
        </Link>
      </p>
    </section>
  );
}