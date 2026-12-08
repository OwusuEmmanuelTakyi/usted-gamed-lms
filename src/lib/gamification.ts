import { createClient } from "@/src/lib/supabase/server";

export type BadgeInfo = {
  code: string;
  name: string;
  icon: string;
  description: string;
};

export type RewardResult = {
  already_done: boolean;
  xp_gained: number;
  total_xp: number;
  level: number;
  leveled_up: boolean;
  streak: number;
  course_completed: boolean;
  new_badges: BadgeInfo[];
};

export type StudentStats = {
  student_id: string;
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
};

export type LeaderboardRow = {
  rank: number;
  display_name: string;
  xp: number;
  is_me: boolean;
};

type LevelProgress = {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  percent: number;
  xpToNext: number;
};

// Calculate the level for an XP total.
export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 25)) + 1;
}

// Return the XP needed to start a level.
export function xpForLevel(level: number): number {
  return 25 * (level - 1) ** 2;
}

export function levelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, xp);
  const level = levelFromXp(safeXp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const percent = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        ((safeXp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100,
      ),
    ),
  );

  return {
    level,
    currentLevelXp,
    nextLevelXp,
    percent,
    xpToNext: Math.max(0, nextLevelXp - safeXp),
  };
}

export function levelTitle(level: number): string {
  if (level >= 7) {
    return "Legend";
  }

  const titles = [
    "Rookie",
    "Explorer",
    "Scholar",
    "Achiever",
    "Expert",
    "Master",
  ];

  return titles[level - 1] ?? "Rookie";
}

// Use Accra's local calendar date for daily streak checks.
export function todayInAccra(): string {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Africa/Accra",
  });
}

export function displayedStreak(stats: StudentStats): number {
  const today = todayInAccra();
  const yesterdayDate = new Date(`${today}T00:00:00.000Z`);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  return stats.last_active_date === today || stats.last_active_date === yesterday
    ? stats.current_streak
    : 0;
}

export function doneToday(stats: StudentStats): boolean {
  return stats.last_active_date === todayInAccra();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseStudentStats(value: unknown): StudentStats {
  if (!isRecord(value)) {
    throw new Error("Received invalid student stats.");
  }

  const studentId = value.student_id;
  const totalXp = value.total_xp;
  const level = value.level;
  const currentStreak = value.current_streak;
  const longestStreak = value.longest_streak;
  const lastActiveDate = value.last_active_date;

  if (
    typeof studentId !== "string" ||
    typeof totalXp !== "number" ||
    typeof level !== "number" ||
    typeof currentStreak !== "number" ||
    typeof longestStreak !== "number" ||
    (typeof lastActiveDate !== "string" && lastActiveDate !== null)
  ) {
    throw new Error("Received invalid student stats.");
  }

  return {
    student_id: studentId,
    total_xp: totalXp,
    level,
    current_streak: currentStreak,
    longest_streak: longestStreak,
    last_active_date: lastActiveDate,
  };
}

function parseBadge(value: unknown): BadgeInfo {
  if (!isRecord(value)) {
    throw new Error("Received invalid badge data.");
  }

  const { code, name, icon, description } = value;
  if (
    typeof code !== "string" ||
    typeof name !== "string" ||
    typeof icon !== "string" ||
    typeof description !== "string"
  ) {
    throw new Error("Received invalid badge data.");
  }

  return { code, name, icon, description };
}

function parseLeaderboardRow(value: unknown): LeaderboardRow {
  if (!isRecord(value)) {
    throw new Error("Received invalid leaderboard data.");
  }

  const rank = Number(value.rank);
  const xp = Number(value.xp);
  const displayName = value.display_name;
  const isMe = value.is_me;

  if (
    !Number.isFinite(rank) ||
    !Number.isFinite(xp) ||
    typeof displayName !== "string" ||
    typeof isMe !== "boolean"
  ) {
    throw new Error("Received invalid leaderboard data.");
  }

  return {
    rank,
    display_name: displayName,
    xp,
    is_me: isMe,
  };
}

export async function getMyStats(userId: string): Promise<StudentStats> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_stats")
    .select(
      "student_id, total_xp, level, current_streak, longest_streak, last_active_date",
    )
    .eq("student_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data === null) {
    return {
      student_id: userId,
      total_xp: 0,
      level: 1,
      current_streak: 0,
      longest_streak: 0,
      last_active_date: null,
    };
  }

  const stats: unknown = data;
  return parseStudentStats(stats);
}

export async function getAllBadgesWithStatus(
  userId: string,
): Promise<Array<BadgeInfo & { earned: boolean }>> {
  const supabase = await createClient();
  const [
    { data: badges, error: badgesError },
    { data: userBadges, error: userBadgesError },
  ] = await Promise.all([
    supabase.from("badges").select("code, name, icon, description").order("name"),
    supabase
      .from("user_badges")
      .select("badge_code")
      .eq("student_id", userId),
  ]);

  if (badgesError) {
    throw badgesError;
  }
  if (userBadgesError) {
    throw userBadgesError;
  }

  const rawBadges: unknown = badges;
  const rawUserBadges: unknown = userBadges;
  if (!Array.isArray(rawBadges) || !Array.isArray(rawUserBadges)) {
    throw new Error("Received invalid badge data.");
  }

  const badgeRows: unknown[] = rawBadges;
  const userBadgeRows: unknown[] = rawUserBadges;
  const earnedCodes = new Set<string>();

  for (const row of userBadgeRows) {
    if (!isRecord(row) || typeof row.badge_code !== "string") {
      throw new Error("Received invalid earned badge data.");
    }
    earnedCodes.add(row.badge_code);
  }

  const badgesWithStatus = badgeRows.map((row) => {
    const badge = parseBadge(row);
    return { ...badge, earned: earnedCodes.has(badge.code) };
  });

  return [
    ...badgesWithStatus.filter((badge) => badge.earned),
    ...badgesWithStatus.filter((badge) => !badge.earned),
  ];
}

export async function getLeaderboard(
  period: "week" | "all",
  limit: number,
): Promise<LeaderboardRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_leaderboard", {
    p_period: period,
    p_limit: limit,
  });

  if (error) {
    throw error;
  }

  const rows: unknown = data;
  if (!Array.isArray(rows)) {
    throw new Error("Received invalid leaderboard data.");
  }

  const leaderboardRows: unknown[] = rows;
  return leaderboardRows.map(parseLeaderboardRow);
}
