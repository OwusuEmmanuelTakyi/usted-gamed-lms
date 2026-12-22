import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import SearchField from "@/src/components/ui/SearchField";
import {
  buttonStyles,
  Card,
  EmptyState,
  formatDate,
  PageHeader,
  PageSkeleton,
  StatusPill,
} from "@/src/components/ui/ui";
import { requireRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";
import PublishButton from "./publish-button";
import ReassignForm from "./reassign-form";

type AdminCoursesPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

type AdminCourse = {
  course_id: string;
  title: string;
  is_published: boolean;
  created_at: string;
  lecturer_id: string;
  lecturer_name: string;
  lecturer_email: string | null;
  student_count: number;
  lesson_count: number;
};

type LecturerOption = {
  id: string;
  full_name: string | null;
  email: string | null;
};

type StatusFilter = "all" | "published" | "draft";

const statusTabs: { label: string; status: StatusFilter }[] = [
  { label: "All", status: "all" },
  { label: "Published", status: "published" },
  { label: "Draft", status: "draft" },
];

function getHref(status: StatusFilter, query: string): string {
  const params = new URLSearchParams();
  if (query) {
    params.set("q", query);
  }
  if (status !== "all") {
    params.set("status", status);
  }
  const search = params.toString();
  return search ? `/admin/courses?${search}` : "/admin/courses";
}

async function AdminCoursesContent({ searchParams }: AdminCoursesPageProps) {
  const [{ q, status }] = await Promise.all([
    searchParams,
    requireRole(["admin"]),
  ]);
  const rawQuery = typeof q === "string" ? q.trim() : "";
  const query = rawQuery.toLowerCase();
  const statusFilter: StatusFilter =
    status === "published" || status === "draft" ? status : "all";

  const supabase = await createClient();
  const [
    { data: courseData, error: coursesError },
    { data: lecturerData, error: lecturersError },
  ] = await Promise.all([
    supabase.rpc("get_admin_courses"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("role", ["lecturer", "admin"])
      .order("full_name", { ascending: true }),
  ]);

  if (coursesError) {
    throw new Error(`Could not load courses: ${coursesError.message}`);
  }
  if (lecturersError) {
    throw new Error("Could not load lecturers. Please try again.");
  }

  const courses = (courseData ?? []) as AdminCourse[];
  const lecturers = (lecturerData ?? []) as LecturerOption[];
  const queryMatches = query
    ? courses.filter(
        (course) =>
          course.title.toLowerCase().includes(query) ||
          course.lecturer_name.toLowerCase().includes(query),
      )
    : courses;
  const counts: Record<StatusFilter, number> = {
    all: queryMatches.length,
    published: queryMatches.filter((course) => course.is_published).length,
    draft: queryMatches.filter((course) => !course.is_published).length,
  };
  const filteredCourses = queryMatches.filter(
    (course) =>
      statusFilter === "all" ||
      (statusFilter === "published") === course.is_published,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Learning"
        title="Courses"
        description="Publish courses when they are ready and keep each one assigned to the right lecturer."
      />

      <Card as="div" className="space-y-4 p-4 sm:p-5">
        <form
          method="get"
          action="/admin/courses"
          role="search"
          className="flex flex-col gap-2 sm:flex-row"
        >
          {statusFilter !== "all" && (
            <input type="hidden" name="status" value={statusFilter} />
          )}
          <SearchField
            id="course-search"
            label="Search courses by title or lecturer"
            placeholder="Search by course title or lecturer"
            defaultValue={rawQuery}
          />
          <div className="flex gap-2">
            <button type="submit" className={`${buttonStyles.primary} flex-1`}>
              Search
            </button>
            {query && (
              <Link href={getHref(statusFilter, "")} className={buttonStyles.secondary}>
                Clear
              </Link>
            )}
          </div>
        </form>

        <nav aria-label="Filter by status">
          <ul className="flex w-max gap-1 rounded-xl bg-stone-100 p-1">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.status;
              return (
                <li key={tab.status}>
                  <Link
                    href={getHref(tab.status, rawQuery)}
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
                        active ? "bg-usted-burgundy text-white" : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {counts[tab.status]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </Card>

      <p className="sr-only" role="status">
        {filteredCourses.length} {filteredCourses.length === 1 ? "course" : "courses"} shown
      </p>

      {filteredCourses.length === 0 ? (
        <Card as="div">
          <EmptyState
            icon={query ? "search" : "book"}
            title={
              query
                ? `No courses match “${rawQuery}”`
                : statusFilter === "draft"
                  ? "No drafts waiting"
                  : statusFilter === "published"
                    ? "Nothing published yet"
                    : "No courses yet"
            }
            description={
              query
                ? "Try a different title or the lecturer's name."
                : "Lecturers create courses from their dashboard."
            }
            action={
              query || statusFilter !== "all" ? (
                <Link href="/admin/courses" className={buttonStyles.secondary}>
                  Show all courses
                </Link>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {filteredCourses.map((course) => (
            <li key={course.course_id}>
              <Card as="article" className="flex h-full flex-col" aria-labelledby={`course-${course.course_id}`}>
                <div className="flex-1 space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2
                      id={`course-${course.course_id}`}
                      className="wrap-break-word text-lg font-bold leading-snug text-usted-charcoal"
                    >
                      {course.title}
                    </h2>
                    <StatusPill tone={course.is_published ? "green" : "amber"}>
                      {course.is_published ? "Published" : "Draft"}
                    </StatusPill>
                  </div>

                  <p className="flex items-center gap-2 text-sm text-stone-600">
                    <Icon name="book" className="h-4 w-4 text-stone-400" />
                    <span className="min-w-0 truncate">
                      {course.lecturer_name}
                      {course.lecturer_email && (
                        <span className="text-stone-400"> · {course.lecturer_email}</span>
                      )}
                    </span>
                  </p>

                  <dl className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-3 text-center">
                    <div>
                      <dt className="text-xs text-stone-500">Students</dt>
                      <dd className="text-lg font-bold tabular-nums text-usted-charcoal">
                        {course.student_count}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-stone-500">Lessons</dt>
                      <dd className="text-lg font-bold tabular-nums text-usted-charcoal">
                        {course.lesson_count}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-stone-500">Created</dt>
                      <dd className="pt-1 text-sm font-semibold text-usted-charcoal">
                        {formatDate(course.created_at)}
                      </dd>
                    </div>
                  </dl>

                  {!course.is_published && course.lesson_count === 0 && (
                    <p className="flex items-start gap-2 text-xs text-amber-800">
                      <Icon name="alert" className="h-4 w-4" />
                      This course has no lessons yet. Check it before publishing.
                    </p>
                  )}
                </div>

                <div className="space-y-3 border-t border-stone-100 p-5">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <Link
                      href={`/lecturer/courses/${course.course_id}`}
                      className={buttonStyles.secondary}
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/lecturer/courses/${course.course_id}/students`}
                      className={buttonStyles.secondary}
                    >
                      Students
                    </Link>
                    <div className="col-span-2 sm:col-span-1">
                      <PublishButton
                        courseId={course.course_id}
                        courseTitle={course.title}
                        isPublished={course.is_published}
                      />
                    </div>
                  </div>
                  <ReassignForm
                    courseId={course.course_id}
                    currentLecturerId={course.lecturer_id}
                    lecturers={lecturers}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminCoursesPage({ searchParams }: AdminCoursesPageProps) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading courses" />}>
      <AdminCoursesContent searchParams={searchParams} />
    </Suspense>
  );
}
