import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ProfileCard from "@/src/components/ProfileCard";
import StudentNav from "@/src/components/StudentNav";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

async function ProfileContent() {
  const currentUser = await requireRole(["student", "lecturer", "admin"]);
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const dashboardHref =
    currentUser.role === "lecturer" ? "/lecturer" : "/dashboard";

  return (
    <>
      <main className="min-h-screen bg-usted-cream px-4 py-6 pb-28 sm:py-10 sm:pb-28">
        <div className="mx-auto max-w-3xl space-y-6">
          <header>
            <Link
              href={dashboardHref}
              className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-usted-burgundy underline underline-offset-4 motion-safe:transition-colors hover:text-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              ← Back to dashboard
            </Link>
            <p className="mt-5 text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
              Account
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
              My profile
            </h1>
            <p className="mt-2 text-gray-600">
              View your account details and sign out securely.
            </p>
          </header>

          <ProfileCard
            fullName={currentUser.fullName}
            email={user.email ?? null}
            role={currentUser.role}
          />
        </div>
      </main>
      {currentUser.role === "student" && <StudentNav active="profile" />}
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
          <p className="mx-auto max-w-3xl rounded-2xl bg-white p-5 text-gray-600 shadow-sm">
            Loading your profile...
          </p>
        </main>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
