"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/auth/actions";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    null,
  );

  return (
    <section className="w-full max-w-md">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
        Account help
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
        Forgot your password?
      </h1>
      <p className="mt-2 text-gray-600">
        Enter your email and we will send a link if an account matches it.
      </p>

      <form
        action={formAction}
        aria-busy={pending}
        className="mt-7 space-y-5"
      >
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
          {pending ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-700">
        Remember your password?{" "}
        <Link
          href="/login"
          className="font-bold text-usted-burgundy underline decoration-usted-burgundy/40 underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep"
        >
          Back to log in
        </Link>
      </p>
    </section>
  );
}
