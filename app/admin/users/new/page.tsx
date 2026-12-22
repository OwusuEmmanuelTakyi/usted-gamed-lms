import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import { Card, PageHeader, PageSkeleton } from "@/src/components/ui/ui";
import { requireRole } from "@/src/lib/auth";
import CreateAccountForm from "./create-account-form";

type NewUserPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

const steps = [
  "The account is ready immediately. No confirmation email is sent.",
  "Share the login details privately, e.g. in person or by direct message.",
  "Students can log in with their student ID or email.",
  "For a student, open their page next to enrol them in courses.",
];

async function NewUserContent({ searchParams }: NewUserPageProps) {
  const [{ role }] = await Promise.all([
    searchParams,
    requireRole(["admin"]),
  ]);
  const defaultRole =
    role === "lecturer" || role === "admin" ? role : "student";
  const isConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Add an account"
        description="Create a login for a student, lecturer or admin. They can sign in straight away."
        back={{ href: "/admin/users", label: "All users" }}
      />

      {!isConfigured && (
        <p
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <Icon name="alert" className="mt-0.5 h-5 w-5" />
          <span>
            Account creation needs the Supabase service-role key. Add{" "}
            <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> to
            the server environment and restart. Until then, people can sign up
            themselves and you can change their role from the{" "}
            <Link href="/admin/users" className="font-semibold underline">
              Users page
            </Link>
            .
          </span>
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
        <CreateAccountForm defaultRole={defaultRole} />

        <Card as="div" className="p-5 lg:sticky lg:top-10">
          <h2 className="flex items-center gap-2 text-sm font-bold text-usted-charcoal">
            <Icon name="sparkles" className="h-4 w-4 text-usted-burgundy" />
            What happens next
          </h2>
          <ol className="mt-3 space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm text-stone-600">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-usted-cream text-xs font-bold text-usted-burgundy">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

export default function NewUserPage({ searchParams }: NewUserPageProps) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading" />}>
      <NewUserContent searchParams={searchParams} />
    </Suspense>
  );
}
