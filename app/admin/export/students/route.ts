import { getCurrentUserWithRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type StudentProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  student_id: string | null;
  created_at: string;
};

type StudentStats = {
  student_id: string;
  total_xp: number;
  level: number;
  current_streak: number;
  last_active_date: string | null;
};

type StudentCountRow = {
  student_id: string;
};

function plainTextResponse(message: string, status: number): Response {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  const safeText =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text)
      ? `'${text}`
      : text;

  return `"${safeText.replace(/"/g, '""')}"`;
}

export async function GET(): Promise<Response> {
  const currentUser = await getCurrentUserWithRole();
  if (!currentUser) {
    return plainTextResponse("Unauthorized", 401);
  }
  if (currentUser.role !== "admin") {
    return plainTextResponse("Forbidden", 403);
  }

  const supabase = await createClient();
  const { data: studentData, error: studentsError } = await supabase
    .from("profiles")
    .select("id, full_name, email, student_id, created_at")
    .eq("role", "student")
    .order("created_at", { ascending: false });

  if (studentsError) {
    throw new Error("Could not export student profiles.");
  }

  const students = (studentData ?? []) as StudentProfile[];
  let stats: StudentStats[] = [];
  let enrollments: StudentCountRow[] = [];
  let completedLessons: StudentCountRow[] = [];

  if (students.length > 0) {
    const studentIds = students.map((student) => student.id);
    const [
      { data: statsData, error: statsError },
      { data: enrollmentData, error: enrollmentsError },
      { data: progressData, error: progressError },
    ] = await Promise.all([
      supabase
        .from("student_stats")
        .select("student_id, total_xp, level, current_streak, last_active_date")
        .in("student_id", studentIds),
      supabase
        .from("enrollments")
        .select("student_id")
        .in("student_id", studentIds),
      supabase
        .from("lesson_progress")
        .select("student_id")
        .in("student_id", studentIds),
    ]);

    if (statsError || enrollmentsError || progressError) {
      throw new Error("Could not load student export details.");
    }

    stats = (statsData ?? []) as StudentStats[];
    enrollments = (enrollmentData ?? []) as StudentCountRow[];
    completedLessons = (progressData ?? []) as StudentCountRow[];
  }

  const statsByStudentId = new Map(
    stats.map((studentStats) => [studentStats.student_id, studentStats]),
  );
  const enrollmentCountByStudentId = new Map<string, number>();
  for (const enrollment of enrollments) {
    enrollmentCountByStudentId.set(
      enrollment.student_id,
      (enrollmentCountByStudentId.get(enrollment.student_id) ?? 0) + 1,
    );
  }

  const completedLessonsByStudentId = new Map<string, number>();
  for (const lesson of completedLessons) {
    completedLessonsByStudentId.set(
      lesson.student_id,
      (completedLessonsByStudentId.get(lesson.student_id) ?? 0) + 1,
    );
  }

  const header = [
    "Name",
    "Student ID",
    "Email",
    "Joined",
    "Enrolled courses",
    "Lessons completed",
    "XP",
    "Level",
    "Current streak",
    "Last active",
  ];
  const rows = students.map((student) => {
    const studentStats = statsByStudentId.get(student.id);
    return [
      student.full_name,
      student.student_id,
      student.email,
      student.created_at,
      enrollmentCountByStudentId.get(student.id) ?? 0,
      completedLessonsByStudentId.get(student.id) ?? 0,
      studentStats?.total_xp ?? 0,
      studentStats?.level ?? 1,
      studentStats?.current_streak ?? 0,
      studentStats?.last_active_date ?? "",
    ];
  });
  const csv = `\uFEFF${[header, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")}`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="students.csv"',
      "Cache-Control": "no-store",
    },
  });
}
