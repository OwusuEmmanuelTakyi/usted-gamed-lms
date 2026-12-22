import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import SearchField from "@/src/components/ui/SearchField";
import {
  Avatar,
  buttonStyles,
  Card,
  EmptyState,
  formatDate,
  PageHeader,
  PageSkeleton,
  RoleBadge,
  type UserRole,
} from "@/src/components/ui/ui";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type UsersPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

type RoleFilter = UserRole | "all";

type UserProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  student_id: string | null;
  role: UserRole;
  created_at: string;
};

type StudentStatsSummary = {
  student_id: string;
  level: number;
  total_xp: number;
};

const LIMIT = 500;

const roleTabs: { label: string; role: RoleFilter }[] = [
  { label: "All", role: "all" },
  { label: "Students", role: "student" },
  { label: "Lecturers", role: "lecturer" },
  { label: "Admins", role: "admin" },
];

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
  const rawQuery = typeof q === "string" ? q.trim() : "";
  const query = rawQuery.toLowerCase();
  const roleFilter: RoleFilter =
    requestedRole === "student" ||
    requestedRole === "lecturer" ||
    requestedRole === "admin"
      ? requestedRole
      : "all";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, student_id, role, created_at")
    .order("created_at", { ascending: false })
    .limit(LIMIT);

  if (error) {
    throw new Error(`Could not load users: ${error.message}`);
  }

  const users = data as UserProfile[];
  const studentIds = users
    .filter((user) => user.role === "student")
    .map((user) => user.id);
  const statsById = new Map<string, StudentStatsSummary>();

  if (studentIds.length > 0) {
    const { data: statsData, error: statsError } = await supabase
      .from("student_stats")
      .select("student_id, level, total_xp")
      .in("student_id", studentIds);

    if (statsError) {
      throw new Error("Could not load student stats. Please try again.");
    }
    for (const row of statsData as StudentStatsSummary[]) {
      statsById.set(row.student_id, row);
    }
  }

  const matchesQuery = (user: UserProfile) =>
    !query ||
    (user.full_name ?? "").toLowerCase().includes(query) ||
    (user.email ?? "").toLowerCase().includes(query) ||
    (user.student_id ?? "").toLowerCase().includes(query);

  const queryMatches = users.filter(matchesQuery);
  const counts: Record<RoleFilter, number> = {
    all: queryMatches.length,
    student: queryMatches.filter((user) => user.role === "student").length,
    lecturer: queryMatches.filter((user) => user.role === "lecturer").length,
    admin: queryMatches.filter((user) => user.role === "admin").length,
  };
  const filteredUsers = queryMatches.filter(
    (user) => roleFilter === "all" || user.role === roleFilter,
  );

  const addHref =
    roleFilter === "lecturer" || roleFilter === "admin"
      ? `/admin/users/new?role=${roleFilter}`
      : "/admin/users/new";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Users"
        description="Find anyone by name, email or student ID. Open a person to enrol them in courses or change their access."
        actions={
          <>
            <a
              href="/admin/export/students"
              download
              className={buttonStyles.secondary}
            >
              <Icon name="download" className="h-4 w-4" />
              Export students
            </a>
            <Link href={addHref} className={buttonStyles.primary}>
              <Icon name="userPlus" className="h-4 w-4" />
              Add account
            </Link>
          </>
        }
      />

      <Card as="div" className="overflow-hidden">
        {/* Toolbar: search + role filter, always visible */}
        <div className="space-y-4 border-b border-stone-100 p-4 sm:p-5">
          <form
            method="get"
            action="/admin/users"
            role="search"
            className="flex flex-col gap-2 sm:flex-row"
          >
            {roleFilter !== "all" && (
              <input type="hidden" name="role" value={roleFilter} />
            )}
            <SearchField
              id="user-search"
              label="Search users by name, email or student ID"
              placeholder="Search by name, email or student ID"
              defaultValue={rawQuery}
            />
            <div className="flex gap-2">
              <button type="submit" className={`${buttonStyles.primary} flex-1`}>
                Search
              </button>
              {query && (
                <Link
                  href={getRoleHref(roleFilter, "")}
                  className={buttonStyles.secondary}
                >
                  Clear
                </Link>
              )}
            </div>
          </form>

          <nav aria-label="Filter by role" className="-mx-1 overflow-x-auto px-1">
            <ul className="flex w-max gap-1 rounded-xl bg-stone-100 p-1">
              {roleTabs.map((tab) => {
                const active = roleFilter === tab.role;
                return (
                  <li key={tab.role}>
                    <Link
                      href={getRoleHref(tab.role, rawQuery)}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy ${
                        active
                          ? "bg-white text-usted-charcoal shadow-sm"
                          : "text-stone-600 hover:text-usted-charcoal"
                      }`}
                    >
                      {tab.label}
                      <span
                        className={`rounded-full px-1.5 text-xs tabular-nums ${
                          active
                            ? "bg-usted-burgundy text-white"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {counts[tab.role]}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <p className="sr-only" role="status">
          {filteredUsers.length} {filteredUsers.length === 1 ? "user" : "users"} shown
        </p>

        {filteredUsers.length === 0 ? (
          <EmptyState
            icon={query ? "search" : "users"}
            title={
              query
                ? `No users match “${rawQuery}”`
                : roleFilter !== "all"
                  ? `No ${roleFilter} accounts yet`
                  : "No users yet"
            }
            description={
              query
                ? "Check the spelling, or search by email or student ID instead."
                : "Create an account and it will appear here."
            }
            action={
              query ? (
                <Link href={getRoleHref(roleFilter, "")} className={buttonStyles.secondary}>
                  Clear search
                </Link>
              ) : (
                <Link href={addHref} className={buttonStyles.primary}>
                  <Icon name="userPlus" className="h-4 w-4" />
                  Add account
                </Link>
              )
            }
          />
        ) : (
          <>
            {/* Wide screens: a scannable table */}
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
                <tr>
                  <th scope="col" className="px-5 py-3">Name</th>
                  <th scope="col" className="px-5 py-3">Student ID</th>
                  <th scope="col" className="px-5 py-3">Role</th>
                  <th scope="col" className="px-5 py-3">Progress</th>
                  <th scope="col" className="px-5 py-3">Joined</th>
                  <th scope="col" className="px-5 py-3">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredUsers.map((user) => {
                  const name = user.full_name?.trim() || "Unnamed user";
                  const stats = statsById.get(user.id);
                  return (
                    <tr
                      key={user.id}
                      className="group motion-safe:transition-colors hover:bg-usted-cream/60"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={name} seed={user.id} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/users/${user.id}`}
                              className="rounded-sm font-semibold text-usted-charcoal hover:text-usted-burgundy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                            >
                              {name}
                            </Link>
                            {user.id === admin.userId && (
                              <span className="ml-2 text-xs font-medium text-stone-500">
                                (you)
                              </span>
                            )}
                            <p className="truncate text-stone-500">
                              {user.email ?? "No email on file"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-stone-700">
                        {user.student_id ?? <span className="text-stone-400">—</span>}
                      </td>
                      <td className="px-5 py-3">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-5 py-3 text-stone-700">
                        {user.role === "student" ? (
                          <span className="tabular-nums">
                            Level {stats?.level ?? 1} ·{" "}
                            {(stats?.total_xp ?? 0).toLocaleString()} XP
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-stone-600">
                        {formatDate(user.created_at)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Link
                          href={`/admin/users/${user.id}`}
                          aria-label={`Open ${name}`}
                          className="inline-grid h-9 w-9 place-items-center rounded-lg text-stone-400 hover:bg-white hover:text-usted-burgundy group-hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                        >
                          <Icon name="chevronRight" className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Phones: one tappable card per person */}
            <ul className="divide-y divide-stone-100 md:hidden">
              {filteredUsers.map((user) => {
                const name = user.full_name?.trim() || "Unnamed user";
                const stats = statsById.get(user.id);
                return (
                  <li key={user.id}>
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="flex items-center gap-3 px-4 py-3.5 hover:bg-usted-cream/60 focus-visible:bg-usted-cream focus-visible:outline-none"
                    >
                      <Avatar name={name} seed={user.id} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-usted-charcoal">
                            {name}
                          </span>
                          <RoleBadge role={user.role} />
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-stone-500">
                          {user.email ?? "No email on file"}
                        </span>
                        {(user.student_id || user.role === "student") && (
                          <span className="mt-0.5 block text-xs text-stone-500">
                            {user.student_id && (
                              <span className="font-mono">{user.student_id}</span>
                            )}
                            {user.student_id && user.role === "student" && " · "}
                            {user.role === "student" &&
                              `Level ${stats?.level ?? 1} · ${(stats?.total_xp ?? 0).toLocaleString()} XP`}
                          </span>
                        )}
                      </span>
                      <Icon name="chevronRight" className="h-4 w-4 text-stone-400" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {users.length === LIMIT && (
          <p className="border-t border-stone-100 px-5 py-3 text-xs text-stone-500">
            Showing the newest {LIMIT} accounts.
          </p>
        )}
      </Card>
    </div>
  );
}

export default function UsersPage({ searchParams }: UsersPageProps) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading users" />}>
      <UsersContent searchParams={searchParams} />
    </Suspense>
  );
}
