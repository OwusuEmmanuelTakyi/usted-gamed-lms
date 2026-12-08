import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { logout } from "@/app/auth/actions";
import { createClient } from "@/src/lib/supabase/server";

// Load the signed-in user's data after the page shell is ready.
async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (error) {
    throw new Error(`Could not load your profile: ${error.message}`);
  }

  const fullName = String(
    profile.full_name || user.user_metadata.full_name || "there",
  );
  const role = String(profile.role);
  const roleMessage =
    role === "student"
      ? "Keep learning and earning points as you progress."
      : role === "lecturer"
        ? "Manage your courses and support your students."
        : role === "admin"
          ? "Manage the learning platform and its users."
          : "Explore your learning dashboard.";

  return (
    <section className="w-full max-w-xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {fullName}
        </h1>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">
          Role: {role}
        </span>
      </div>

      <p className="mt-4 text-gray-600">{roleMessage}</p>

      {role === "student" && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/courses"
            className="inline-flex min-h-11 items-center rounded-md bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
          >
            Browse courses
          </Link>
          <Link
            href="/my-learning"
            className="inline-flex min-h-11 items-center rounded-md border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50"
          >
            My learning
          </Link>
        </div>
      )}

      {(role === "lecturer" || role === "admin") && (
        <Link
          href="/lecturer"
          className="mt-6 inline-flex rounded-md bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
        >
          Manage my courses
        </Link>
      )}

      <form action={logout} className="mt-6">
        <button
          type="submit"
          className="rounded-md border border-gray-300 px-4 py-2 font-medium text-gray-700 hover:bg-gray-50"
        >
          Log out
        </button>
      </form>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <Suspense
        fallback={
          <p className="rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-600">
            Loading your dashboard...
          </p>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}