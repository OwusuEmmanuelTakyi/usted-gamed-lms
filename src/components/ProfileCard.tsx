import { logout } from "@/app/auth/actions";

type UserRole = "student" | "lecturer" | "admin";

type ProfileCardProps = {
  fullName: string;
  email: string | null;
  role: UserRole;
};

const roleLabels: Record<UserRole, string> = {
  student: "Student",
  lecturer: "Lecturer",
  admin: "Admin",
};

export default function ProfileCard({
  fullName,
  email,
  role,
}: ProfileCardProps) {
  const initial = fullName.trim().charAt(0).toUpperCase() || "U";

  return (
    <section
      aria-labelledby="profile-heading"
      className="rounded-2xl border border-usted-burgundy/10 bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-5"
    >
      <div className="flex min-w-0 items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-usted-burgundy text-lg font-bold text-usted-gold"
        >
          {initial}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-usted-burgundy">
            Your profile
          </p>
          <h2
            id="profile-heading"
            className="mt-1 break-words text-lg font-bold text-usted-charcoal"
          >
            {fullName}
          </h2>
          <p className="break-all text-sm text-gray-600">
            {email ?? "Email not available"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:mt-0 sm:justify-end sm:border-0 sm:pt-0">
        <span className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-bold text-usted-burgundy ring-1 ring-inset ring-amber-200">
          {roleLabels[role]}
        </span>
        <form action={logout}>
          <button
            type="submit"
            className="min-h-11 rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 motion-safe:transition-colors hover:border-usted-burgundy/40 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Log out
          </button>
        </form>
      </div>
    </section>
  );
}
