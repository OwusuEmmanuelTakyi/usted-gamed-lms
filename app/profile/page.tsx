import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ProfileCard from "@/src/components/ProfileCard";
import StudentNav from "@/src/components/StudentNav";
import { Icon } from "@/src/components/ui/icons";
import { formatDate } from "@/src/components/ui/ui";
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

  const { data: certificateRows } =
    currentUser.role === "student"
      ? await supabase
          .from("course_certificates")
          .select("code, course_title, issued_at")
          .eq("student_id", currentUser.userId)
          .order("issued_at", { ascending: false })
      : { data: null };
  const certificates = certificateRows ?? [];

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

          {currentUser.role === "student" && (
            <section
              aria-labelledby="certificates-heading"
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2 id="certificates-heading" className="text-lg font-bold text-usted-charcoal">
                My certificates
              </h2>
              {certificates.length === 0 ? (
                <p className="mt-2 text-sm text-gray-600">
                  Finish every lesson in a course to earn its certificate.
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {certificates.map((certificate) => (
                    <li key={certificate.code}>
                      <Link
                        href={`/certificates/${certificate.code}`}
                        className="flex min-h-14 items-center gap-3 rounded-xl border border-gray-200 px-3 py-2 hover:border-usted-burgundy/40 hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-usted-gold/30 text-[#6b5200]">
                          <Icon name="award" className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-usted-charcoal">
                            {certificate.course_title}
                          </span>
                          <span className="block text-xs text-gray-600">
                            Issued {formatDate(certificate.issued_at)} · {certificate.code}
                          </span>
                        </span>
                        <Icon name="chevronRight" className="h-4 w-4 text-gray-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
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
