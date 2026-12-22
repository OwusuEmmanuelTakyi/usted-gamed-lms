"use client";

import { useMemo, useState } from "react";
import StartChatButton from "@/src/components/chat/StartChatButton";
import CopyButton from "@/src/components/ui/CopyButton";
import { Icon } from "@/src/components/ui/icons";
import { Avatar, buttonStyles, EmptyState } from "@/src/components/ui/ui";

export type RosterStudent = {
  student_id: string;
  full_name: string;
  student_number: string | null;
  email: string | null;
  enrolled_at: string;
  lessons_done: number;
  total_lessons: number;
  last_active: string | null;
  avg_quiz_percent: number | null;
  total_xp: number;
};

type SortKey = "name" | "progress" | "active";

const DAY_MS = 86_400_000;

function progressOf(student: RosterStudent): number {
  return student.total_lessons === 0
    ? 0
    : Math.round(
        (Math.min(student.lessons_done, student.total_lessons) / student.total_lessons) * 100,
      );
}

function lastActiveLabel(timestamp: string | null, now: number): string {
  if (!timestamp) {
    return "Not started";
  }
  const days = Math.max(0, Math.floor((now - Date.parse(timestamp)) / DAY_MS));
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }
  return `${days} days ago`;
}

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  // Quote everything; neutralise spreadsheet formulas.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function RosterTable({
  students,
  courseTitle,
  courseId,
  canMessage,
  now,
}: {
  students: RosterStudent[];
  courseTitle: string;
  courseId: string;
  canMessage: boolean;
  now: number;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("name");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? students.filter(
          (student) =>
            student.full_name.toLowerCase().includes(q) ||
            (student.email ?? "").toLowerCase().includes(q) ||
            (student.student_number ?? "").toLowerCase().includes(q),
        )
      : students;

    return [...filtered].sort((a, b) => {
      if (sort === "progress") {
        return progressOf(b) - progressOf(a);
      }
      if (sort === "active") {
        return (b.last_active ? Date.parse(b.last_active) : 0) -
          (a.last_active ? Date.parse(a.last_active) : 0);
      }
      return a.full_name.localeCompare(b.full_name);
    });
  }, [students, query, sort]);

  function downloadCsv() {
    const header = ["Name", "Student ID", "Email", "Lessons done", "Total lessons", "Progress %", "Quiz average %", "XP", "Last active"];
    const rows = students.map((student) => [
      student.full_name,
      student.student_number,
      student.email,
      student.lessons_done,
      student.total_lessons,
      progressOf(student),
      student.avg_quiz_percent,
      student.total_xp,
      student.last_active ?? "",
    ]);
    const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${courseTitle.replace(/[^\w-]+/g, "-").toLowerCase()}-students.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (students.length === 0) {
    return (
      <EmptyState
        icon="users"
        title="No students yet"
        description="Once the course is published, students can enrol from the catalogue. An admin can also enrol them for you."
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="roster-search" className="sr-only">
            Search students by name, student ID or email
          </label>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            id="roster-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, student ID or email"
            className="min-h-11 w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-stone-400 focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
        </div>
        <div className="flex gap-2">
          <label htmlFor="roster-sort" className="sr-only">Sort students</label>
          <select
            id="roster-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm outline-none focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          >
            <option value="name">Sort: Name A–Z</option>
            <option value="progress">Sort: Most progress</option>
            <option value="active">Sort: Recently active</option>
          </select>
          <button type="button" onClick={downloadCsv} className={buttonStyles.secondary}>
            <Icon name="download" className="h-4 w-4" />
            <span className="hidden sm:inline">CSV</span>
            <span className="sr-only sm:hidden">Download CSV</span>
          </button>
        </div>
      </div>

      <p className="sr-only" role="status">
        {visible.length} of {students.length} students shown
      </p>

      {visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={`No students match “${query}”`}
          description="Try part of their name, their student ID or email."
          action={
            <button type="button" onClick={() => setQuery("")} className={buttonStyles.secondary}>
              Clear search
            </button>
          }
        />
      ) : (
        <ul className="divide-y divide-stone-100">
          {visible.map((student) => {
            const progress = progressOf(student);
            return (
              <li
                key={student.student_id}
                className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] lg:items-center"
              >
                {/* Who */}
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar name={student.full_name} seed={student.student_id} />
                  <div className="min-w-0">
                    <p className="font-semibold text-usted-charcoal">{student.full_name}</p>
                    <dl className="mt-0.5 space-y-0.5 text-sm text-stone-600">
                      <div className="flex items-center gap-1.5">
                        <dt><Icon name="idCard" className="h-3.5 w-3.5 text-stone-400" /><span className="sr-only">Student ID</span></dt>
                        <dd className="font-mono text-xs">
                          {student.student_number ?? <span className="font-sans text-stone-400">No student ID</span>}
                        </dd>
                        {student.student_number && (
                          <CopyButton value={student.student_number} label="student ID" />
                        )}
                      </div>
                      <div className="flex min-w-0 items-center gap-1.5">
                        <dt><Icon name="mail" className="h-3.5 w-3.5 text-stone-400" /><span className="sr-only">Email</span></dt>
                        <dd className="min-w-0 truncate">
                          {student.email ? (
                            <a href={`mailto:${student.email}`} className="hover:text-usted-burgundy hover:underline">
                              {student.email}
                            </a>
                          ) : (
                            <span className="text-stone-400">No email</span>
                          )}
                        </dd>
                        {student.email && <CopyButton value={student.email} label="email" />}
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Progress */}
                <div className="min-w-0">
                  <div className="flex items-center justify-between text-xs text-stone-600">
                    <span>
                      {student.lessons_done}/{student.total_lessons} lessons
                    </span>
                    <span className="font-semibold text-usted-charcoal">{progress}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${student.full_name}'s progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100"
                  >
                    <div
                      className={`h-full rounded-full ${progress === 100 ? "bg-emerald-600" : "bg-usted-burgundy"}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-stone-500">
                    <span suppressHydrationWarning>
                      <Icon name="clock" className="mr-1 inline h-3 w-3" />
                      {lastActiveLabel(student.last_active, now)}
                    </span>
                    <span>
                      Quiz {student.avg_quiz_percent === null ? "–" : `${student.avg_quiz_percent}%`}
                    </span>
                    <span>{student.total_xp.toLocaleString()} XP</span>
                  </p>
                </div>

                {/* Actions */}
                {canMessage && (
                  <StartChatButton
                    courseId={courseId}
                    studentId={student.student_id}
                    label="Message"
                    className="lg:w-36"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
