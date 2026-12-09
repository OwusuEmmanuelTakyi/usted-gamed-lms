"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updatePassword } from "@/app/auth/actions";

export default function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePassword, null);

  return (
    <section className="w-full max-w-md">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
        Secure your account
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
        Choose a new password
      </h1>
      <p className="mt-2 text-gray-600">
        Create a password with at least 8 characters.
      </p>

      <form
        action={formAction}
        aria-busy={pending}
        className="mt-7 space-y-5"
      >
        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            New password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className="min-h-12 w-full rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none motion-safe:transition-colors focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-2 block text-sm font-semibold text-usted-charcoal"
          >
            Confirm password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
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

        <button
          type="submit"
          disabled={pending}
          className="min-h-12 w-full rounded-xl bg-usted-burgundy px-4 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Updating password..." : "Update password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-700">
        Need a new reset link?{" "}
        <Link
          href="/forgot-password"
          className="font-bold text-usted-burgundy underline decoration-usted-burgundy/40 underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep"
        >
          Request another
        </Link>
      </p>
    </section>
  );
}
