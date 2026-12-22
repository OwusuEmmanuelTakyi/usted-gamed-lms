"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createAccount } from "@/app/admin/actions";
import { Icon, type IconName } from "@/src/components/ui/icons";
import {
  buttonStyles,
  Card,
  FormMessage,
  inputStyles,
  RoleBadge,
  type UserRole,
} from "@/src/components/ui/ui";

const roleOptions: {
  value: UserRole;
  label: string;
  hint: string;
  icon: IconName;
}[] = [
  {
    value: "student",
    label: "Student",
    hint: "Takes courses, earns XP and badges",
    icon: "graduation",
  },
  {
    value: "lecturer",
    label: "Lecturer",
    hint: "Builds courses and sees their students",
    icon: "book",
  },
  {
    value: "admin",
    label: "Admin",
    hint: "Full access to every user and course",
    icon: "shield",
  },
];

// Readable characters only (no 0/O or 1/l/I) so the password is easy to share.
const passwordChars =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function generatePassword(length = 12): string {
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(
    values,
    (value) => passwordChars[value % passwordChars.length],
  ).join("");
}

function isUserRole(value: string | undefined): value is UserRole {
  return value === "student" || value === "lecturer" || value === "admin";
}

export default function CreateAccountForm({
  defaultRole,
}: {
  defaultRole: UserRole;
}) {
  const [state, formAction, pending] = useActionState(createAccount, null);
  const [password, setPassword] = useState("");
  const [shownPassword, setShownPassword] = useState("");
  const [copied, setCopied] = useState(false);
  // The action keeps returning the last result, so remember which
  // created account the admin has already moved on from.
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  if (state?.created && state.created.userId !== dismissedId) {
    const { userId, fullName, email, role, studentId } = state.created;
    const loginWith = studentId ? `${email} or ${studentId}` : email;

    return (
      <Card className="overflow-hidden" role="status" aria-live="polite">
        <div className="flex items-start gap-4 border-b border-emerald-100 bg-emerald-50 px-5 py-5 sm:px-6">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
            <Icon name="check" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-usted-charcoal">
              Account created
            </h2>
            <p className="mt-0.5 text-sm text-stone-700">
              <strong>{fullName}</strong> can sign in now as{" "}
              <RoleBadge role={role} />
            </p>
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <dl className="divide-y divide-stone-100 rounded-xl border border-stone-200">
            <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-sm font-medium text-stone-600">Sign in with</dt>
              <dd className="break-all font-mono text-sm text-usted-charcoal">
                {loginWith}
              </dd>
            </div>
            <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-sm font-medium text-stone-600">
                Temporary password
              </dt>
              <dd className="break-all font-mono text-sm text-usted-charcoal">
                {shownPassword}
              </dd>
            </div>
          </dl>

          <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
            <Icon name="key" className="mt-0.5 h-4 w-4" />
            Share these privately. The password is not shown again; they can
            change it with “Forgot password” after signing in.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(
                  `Sign in at USTED LearnAI\nLogin: ${loginWith}\nTemporary password: ${shownPassword}`,
                );
                setCopied(true);
              }}
              className={buttonStyles.secondary}
            >
              <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
              {copied ? "Copied" : "Copy login details"}
            </button>
            <Link href={`/admin/users/${userId}`} className={buttonStyles.primary}>
              {role === "student" ? "Enrol in courses" : "View account"}
              <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setPassword("");
                setShownPassword("");
                setCopied(false);
                setDismissedId(userId);
              }}
              className={buttonStyles.ghost}
            >
              Create another
            </button>
          </div>
        </div>
      </Card>
    );
  }

  const values = state?.error ? state.values : undefined;
  const startRole = isUserRole(values?.role) ? values.role : defaultRole;

  return (
    <CreateForm
      formAction={formAction}
      pending={pending}
      error={state?.error}
      values={values}
      startRole={startRole}
      password={password}
      onPasswordChange={setPassword}
      onSubmit={() => {
        setShownPassword(password);
        setCopied(false);
      }}
    />
  );
}

function CreateForm({
  formAction,
  pending,
  error,
  values,
  startRole,
  password,
  onPasswordChange,
  onSubmit,
}: {
  formAction: (formData: FormData) => void;
  pending: boolean;
  error?: string;
  values?: { fullName: string; email: string; studentId: string };
  startRole: UserRole;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
}) {
  const [role, setRole] = useState<UserRole>(startRole);

  return (
    <Card as="div">
      <form
        action={formAction}
        onSubmit={onSubmit}
        aria-busy={pending}
        className="space-y-6 p-5 sm:p-6"
      >
        <fieldset>
          <legend className="text-sm font-semibold text-usted-charcoal">
            1. Account type
          </legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {roleOptions.map((option) => (
              <label
                key={option.value}
                className="relative flex cursor-pointer flex-col gap-2 rounded-xl border border-stone-200 p-4 motion-safe:transition-colors hover:border-usted-burgundy/40 has-checked:border-usted-burgundy has-checked:bg-usted-burgundy/[0.04] has-checked:ring-1 has-checked:ring-usted-burgundy has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-usted-burgundy"
              >
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={role === option.value}
                  onChange={() => setRole(option.value)}
                  disabled={pending}
                  className="sr-only"
                />
                <span className="flex items-center justify-between">
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-lg ${
                      role === option.value
                        ? "bg-usted-burgundy text-white"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    <Icon name={option.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span
                    aria-hidden="true"
                    className={`grid h-5 w-5 place-items-center rounded-full border text-white ${
                      role === option.value
                        ? "border-usted-burgundy bg-usted-burgundy"
                        : "border-stone-300"
                    }`}
                  >
                    {role === option.value && <Icon name="check" className="h-3 w-3" />}
                  </span>
                </span>
                <span>
                  <span className="block font-semibold text-usted-charcoal">
                    {option.label}
                  </span>
                  <span className="block text-xs leading-5 text-stone-600">
                    {option.hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-usted-charcoal">
            2. Their details
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="new-full-name" className="mb-1.5 block text-sm font-medium text-stone-700">
                Full name
              </label>
              <input
                id="new-full-name"
                name="fullName"
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="off"
                defaultValue={values?.fullName}
                disabled={pending}
                placeholder="e.g. Ama Mensah"
                className={inputStyles}
              />
            </div>
            <div className={role === "student" ? "" : "sm:col-span-2"}>
              <label htmlFor="new-email" className="mb-1.5 block text-sm font-medium text-stone-700">
                Email
              </label>
              <input
                id="new-email"
                name="email"
                type="email"
                required
                autoComplete="off"
                defaultValue={values?.email}
                disabled={pending}
                placeholder="name@example.com"
                className={inputStyles}
              />
            </div>
            {role === "student" && (
              <div>
                <label htmlFor="new-student-id" className="mb-1.5 block text-sm font-medium text-stone-700">
                  Student ID
                </label>
                <input
                  id="new-student-id"
                  name="studentId"
                  type="text"
                  required
                  minLength={4}
                  maxLength={20}
                  pattern="[A-Za-z0-9][A-Za-z0-9\/.\-]{3,19}"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  defaultValue={values?.studentId}
                  disabled={pending}
                  placeholder="e.g. 5211040123"
                  aria-describedby="new-student-id-hint"
                  className={`${inputStyles} font-mono uppercase`}
                />
                <p id="new-student-id-hint" className="mt-1.5 text-xs text-stone-500">
                  They can log in with this instead of their email.
                </p>
              </div>
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-usted-charcoal">
            3. Temporary password
          </legend>
          <label htmlFor="new-password" className="sr-only">
            Temporary password
          </label>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              id="new-password"
              name="password"
              type="text"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              spellCheck={false}
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              disabled={pending}
              placeholder="At least 8 characters"
              aria-describedby="new-password-hint"
              className={`${inputStyles} font-mono`}
            />
            <button
              type="button"
              onClick={() => onPasswordChange(generatePassword())}
              disabled={pending}
              className={`${buttonStyles.secondary} shrink-0`}
            >
              <Icon name="sparkles" className="h-4 w-4" />
              Generate
            </button>
          </div>
          <p id="new-password-hint" className="mt-1.5 text-xs text-stone-500">
            You will see it once more after the account is created, to copy and share.
          </p>
        </fieldset>

        <FormMessage error={error} />

        <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-5 sm:flex-row sm:justify-end">
          <Link href="/admin/users" className={buttonStyles.ghost}>
            Cancel
          </Link>
          <button type="submit" disabled={pending} className={buttonStyles.primary}>
            <Icon name="userPlus" className="h-4 w-4" />
            {pending
              ? "Creating account…"
              : `Create ${roleOptions.find((option) => option.value === role)?.label.toLowerCase()} account`}
          </button>
        </div>
      </form>
    </Card>
  );
}
