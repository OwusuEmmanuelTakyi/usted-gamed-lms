"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/auth/actions";

// useActionState connects this form to the server login action.
export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, null);

  return (
    <section className="w-full max-w-md">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
        Welcome back
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
        Log in
      </h1>
      <p className="mt-2 text-gray-600">
        Enter your details to continue your learning journey.
      </p>

      <form
        action={formAction}
        aria-busy={pending}
        className="mt-7 space-y-5"
      >
        <div>
          <label
            htmlFor="identifier"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            Email or student ID
          </label>
          <input
            id="identifier"
            name="identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            aria-describedby="identifier-hint"
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none motion-safe:transition-colors placeholder:text-gray-500 focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <p id="identifier-hint" className="mt-2 text-xs text-gray-600">
            Students who joined with a student ID can use it here.
          </p>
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
            autoComplete="current-password"
            required
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none motion-safe:transition-colors placeholder:text-gray-500 focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <Link
            href="/forgot-password"
            className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-usted-burgundy underline decoration-usted-burgundy/40 underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Forgot your password?
          </Link>
        </div>

        {state?.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="min-h-12 w-full rounded-xl bg-usted-burgundy px-4 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-700">
        Need an account?{" "}
        <Link
          href="/signup"
          className="font-bold text-usted-burgundy underline decoration-usted-burgundy/40 underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep"
        >
          Sign up
        </Link>
      </p>
    </section>
  );
}