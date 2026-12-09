import Link from "next/link";
import { Fragment, Suspense } from "react";
import { requireRole } from "@/src/lib/auth";
import { getLeaderboard } from "@/src/lib/gamification";
import StudentNav from "@/src/components/StudentNav";

type LeaderboardPageProps = {
  searchParams: Promise<{ period?: string | string[] }>;
};

type Period = "week" | "all";

function rankLabel(rank: number): string {
  if (rank === 1) {
    return "🥇";
  }
  if (rank === 2) {
    return "🥈";
  }
  if (rank === 3) {
    return "🥉";
  }
  return String(rank);
}

async function LeaderboardContent({ searchParams }: LeaderboardPageProps) {
  const { period: requestedPeriod } = await searchParams;
  // Use the weekly view for missing or unsupported values.
  const period: Period = requestedPeriod === "all" ? "all" : "week";

  await requireRole(["student"]);
  const leaderboard = await getLeaderboard(period, 10);
  const description =
    period === "week"
      ? "Resets every Monday. Everyone starts fresh! 🎯"
      : "Total XP since you joined";

  return (
    <main className="min-h-screen bg-usted-cream px-4 py-8 pb-28 sm:py-12 sm:pb-28">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Leaderboard</h1>
        </header>

        <nav
          aria-label="Leaderboard period"
          className="mb-6 grid grid-cols-2 rounded-xl border border-gray-200 bg-white p-1"
        >
          <Link
            href="/leaderboard"
            aria-current={period === "week" ? "page" : undefined}
            className={`flex min-h-12 items-center justify-center rounded-lg px-3 text-center font-semibold ${
              period === "week"
                ? "bg-usted-burgundy text-white"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            This week
          </Link>
          <Link
            href="/leaderboard?period=all"
            aria-current={period === "all" ? "page" : undefined}
            className={`flex min-h-12 items-center justify-center rounded-lg px-3 text-center font-semibold ${
              period === "all"
                ? "bg-usted-burgundy text-white"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            All time
          </Link>
        </nav>
        <p className="mb-6 text-gray-600">{description}</p>

        {leaderboard.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center sm:p-8">
            <p className="text-lg font-semibold text-gray-900">
              No XP yet this week. Complete a lesson to take the #1 spot! 🚀
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex min-h-12 items-center justify-center rounded-lg bg-usted-burgundy px-5 py-3 font-semibold text-white hover:bg-usted-burgundy-deep"
            >
              Go to dashboard
            </Link>
          </section>
        ) : (
          <ol className="space-y-3">
            {leaderboard.map((row, index) => (
              <Fragment key={`${row.rank}-${index}`}>
                {row.is_me && row.rank > 10 && (
                  <li
                    aria-hidden="true"
                    className="py-1 text-center text-lg font-semibold tracking-widest text-gray-400"
                  >
                    ...
                  </li>
                )}
                <li
                  className={`flex min-h-20 items-center gap-4 rounded-xl border bg-white p-4 shadow-sm ${
                    row.is_me
                      ? "border-usted-burgundy bg-usted-cream ring-1 ring-usted-burgundy/20"
                      : "border-gray-200"
                  }`}
                >
                  <span
                    aria-label={`Rank ${row.rank}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg font-bold text-gray-800"
                  >
                    {rankLabel(row.rank)}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-gray-900">
                    {row.display_name}
                  </span>
                  {row.is_me && (
                    <span className="rounded-full bg-usted-cream px-3 py-1 text-xs font-bold text-usted-burgundy">
                      You
                    </span>
                  )}
                  <span className="shrink-0 text-sm font-bold text-gray-700">
                    {row.xp} XP
                  </span>
                </li>
              </Fragment>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}

export default function LeaderboardPage({
  searchParams,
}: LeaderboardPageProps) {
  return (
    <>
      <Suspense
        fallback={
          <main className="min-h-screen bg-usted-cream px-4 py-8 pb-28 sm:py-12 sm:pb-28">
            <p className="mx-auto max-w-2xl rounded-xl bg-white p-6 text-gray-600">
              Loading leaderboard...
            </p>
          </main>
        }
      >
        <LeaderboardContent searchParams={searchParams} />
      </Suspense>
      <StudentNav active="ranks" />
    </>
  );
}
