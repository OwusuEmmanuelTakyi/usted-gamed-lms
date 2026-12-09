import Link from "next/link";
import { Suspense } from "react";
import AdminNav from "@/src/components/AdminNav";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import RoleForm from "./role-form";

type UsersPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

type UserRole = "student" | "lecturer" | "admin";
type RoleFilter = UserRole | "all";

type UserProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  created_at: string;
};

type StudentStatsSummary = {
  student_id: string;
  level: number;
  total_xp: number;
};

const roleTabs: { label: string; role: RoleFilter }[] = [
  { label: "All", role: "all" },
  { label: "Students", role: "student" },
  { label: "Lecturers", role: "lecturer" },
  { label: "Admins", role: "admin" },
];

const roleStyles: Record<UserRole, string> = {
  student: "bg-usted-cream text-usted-burgundy ring-usted-burgundy/20",
  lecturer: "bg-usted-gold/25 text-usted-charcoal ring-usted-gold",
  admin: "bg-usted-burgundy text-white ring-usted-burgundy",
};

function getRoleHref(role: RoleFilter, query: string): string {
  const params = new URLSearchParams();
  if (query) {
    params.set("q", query);
  }
  if (role !== "all") {
    params.set("role", role);
  }

  const search = params.toString();
  return search ? `/admin/users?${search}` : "/admin/users";
}

async function UsersContent({ searchParams }: UsersPageProps) {
  const [{ q, role: requestedRole }, admin] = await Promise.all([
    searchParams,
    requireRole(["admin"]),
  ]);
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  const roleFilter: RoleFilter =
    requestedRole === "student" ||
    requestedRole === "lecturer" ||
    requestedRole === "admin"
      ? requestedRole
      : "all";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    throw new Error("Could not load users. Please try again.");
  }

  const users = data as UserProfile[];
  const studentIds = users
    .filter((user) => user.role === "student")
    .map((user) => user.id);
  const studentStatsById = new Map<string, StudentStatsSummary>();

  if (studentIds.length > 0) {
    const { data: statsData, error: statsError } = await supabase
      .from("student_stats")
      .select("student_id, level, total_xp")
      .in("student_id", studentIds);

    if (statsError) {
      throw new Error("Could not load student stats. Please try again.");
    }

    const stats = statsData as StudentStatsSummary[];
    for (const student of stats) {
      studentStatsById.set(student.student_id, student);
    }
  }

  const queryMatches = query
    ? users.filter(
        (user) =>
          (user.full_name ?? "").toLowerCase().includes(query) ||
          (user.email ?? "").toLowerCase().includes(query),
      )
    : users;
  const filteredUsers = queryMatches.filter(
    (user) => roleFilter === "all" || user.role === roleFilter,
  );

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-usted-burgundy">
            Admin workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-usted-charcoal sm:text-4xl">
            Manage users
          </h1>
          <p className="mt-2 text-gray-600">
            Search accounts and update their access role.
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
            New lecturers sign up as students first. Find them here and change
            their role to Lecturer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/admin/export/students"
            download
            className="inline-flex min-h-11 items-center rounded-xl bg-usted-burgundy px-4 py-2 text-sm font-semibold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Download students (CSV)
          </a>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-xl border border-usted-burgundy/20 bg-white px-4 py-2 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Back to dashboard
          </Link>
        </div>
      </header>

      <form
        method="get"
        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <label
          htmlFor="user-search"
          className="mb-2 block text-sm font-semibold text-usted-charcoal"
        >
          Search by name or email
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          {roleFilter !== "all" && (
            <input type="hidden" name="role" value={roleFilter} />
          )}
          <input
            id="user-search"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Type a name or email"
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-gray-300 bg-usted-cream px-4 py-3 text-gray-900 outline-none focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <button
            type="submit"
            className="min-h-12 rounded-xl bg-usted-burgundy px-5 py-3 font-bold text-white motion-safe:transition-colors hover:bg-usted-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            Search
          </button>
          {query && (
            <Link
              href={getRoleHref(roleFilter, "")}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <nav
        aria-label="Filter users by role"
        className="-mx-1 overflow-x-auto px-1"
      >
        <div className="flex w-max gap-2">
          {roleTabs.map((tab) => {
            const isActive = roleFilter === tab.role;
            return (
              <Link
                key={tab.role}
                href={getRoleHref(tab.role, query)}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-bold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy ${
                  isActive
                    ? "bg-usted-burgundy text-white"
                    : "border border-usted-burgundy/20 bg-white text-usted-burgundy hover:bg-usted-cream"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <section aria-labelledby="user-list-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2
            id="user-list-heading"
            className="text-xl font-bold text-usted-charcoal"
          >
            Users
          </h2>
          <p className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-usted-burgundy shadow-sm">
            {filteredUsers.length}{" "}
            {filteredUsers.length === 1 ? "user" : "users"}
          </p>
        </div>
        {users.length === 200 && (
          <p className="mb-4 text-sm text-gray-600">
            Showing the newest 200 people
          </p>
        )}

        {filteredUsers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-usted-burgundy/25 bg-white p-6 text-center text-gray-700">
            {query
              ? "No users match that search. Try another name or email."
              : roleFilter !== "all"
                ? `No ${roleFilter} accounts were found.`
              : "No users have joined yet."}
          </p>
        ) : (
          <ul className="space-y-3">
            {filteredUsers.map((user) => {
              const isCurrentAdmin = user.id === admin.userId;
              const name = user.full_name?.trim() || "Unnamed user";

              return (
                <li
                  key={user.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-lg font-bold text-usted-charcoal">
                          <Link
                            href={`/admin/users/${user.id}`}
                            className="rounded-sm hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                          >
                            {name}
                          </Link>
                        </h3>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ring-inset ${roleStyles[user.role]}`}
                        >
                          {user.role}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-sm text-gray-600">
                        {user.email ?? "No email available"}
                      </p>
                      {user.role === "student" && (
                        <p className="mt-2 text-sm font-semibold text-usted-burgundy">
                          Level {studentStatsById.get(user.id)?.level ?? 1} ·{" "}
                          {(
                            studentStatsById.get(user.id)?.total_xp ?? 0
                          ).toLocaleString()}{" "}
                          XP
                        </p>
                      )}
                    </div>

                    {isCurrentAdmin ? (
                      <span className="inline-flex min-h-11 items-center text-sm font-semibold text-gray-500">
                        (you)
                      </span>
                    ) : (
                      <RoleForm
                        userId={user.id}
                        userName={name}
                        currentRole={user.role}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export default function UsersPage({ searchParams }: UsersPageProps) {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <AdminNav active="users" />
        <Suspense
          fallback={
            <p className="rounded-2xl bg-white p-6 text-gray-600 shadow-sm">
              Loading users...
            </p>
          }
        >
          <UsersContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
