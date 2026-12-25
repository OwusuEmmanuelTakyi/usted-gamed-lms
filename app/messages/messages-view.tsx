import { redirect } from "next/navigation";
import ChatWorkspace from "@/src/components/chat/ChatWorkspace";
import StartChatButton from "@/src/components/chat/StartChatButton";
import { getCurrentUserWithRole } from "@/src/lib/auth";
import { createClient } from "@/src/lib/supabase/server";

type EnrolledCourse = {
  course_id: string;
  courses: { id: string; title: string } | null;
};

// Shared by /messages and /messages/[conversationId] for students.
export default async function StudentMessagesView({
  conversationId,
}: {
  conversationId: string | null;
}) {
  const user = await getCurrentUserWithRole();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "student") {
    redirect(
      conversationId ? `/lecturer/messages/${conversationId}` : "/lecturer/messages",
    );
  }

  const supabase = await createClient();
  const [{ data: enrolled, error: enrolledError }, { data: existing, error: existingError }] =
    await Promise.all([
      supabase
        .from("enrollments")
        .select("course_id, courses(id, title)")
        .eq("student_id", user.userId),
      supabase.from("course_conversations").select("course_id").eq("student_id", user.userId),
    ]);

  if (enrolledError || existingError) {
    throw new Error("Could not load your courses. Please try again.");
  }

  const startedCourseIds = new Set(
    (existing ?? []).map((row) => row.course_id as string),
  );
  const coursesToStart = ((enrolled ?? []) as unknown as EnrolledCourse[])
    .map((row) => row.courses)
    .filter(
      (course): course is { id: string; title: string } =>
        course !== null && !startedCourseIds.has(course.id),
    );

  const listFooter =
    coursesToStart.length > 0 ? (
      <div className="border-t border-stone-100 px-4 py-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
          Message a lecturer
        </h3>
        <ul className="mt-3 space-y-2">
          {coursesToStart.map((course) => (
            <li key={course.id} className="rounded-xl border border-stone-200 p-3">
              <p className="mb-2 truncate text-sm font-semibold text-usted-charcoal">
                {course.title}
              </p>
              <StartChatButton courseId={course.id} label="Start chat" />
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <ChatWorkspace
      viewer="student"
      userId={user.userId}
      activeConversationId={conversationId}
      listFooter={listFooter}
      heightClass="h-[calc(100dvh-14rem)] sm:h-[calc(100dvh-15rem)]"
    />
  );
}
