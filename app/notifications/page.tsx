import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import NotificationFeed from "@/src/components/notifications/NotificationFeed";
import StudentNav from "@/src/components/StudentNav";
import { PageHeader, PageSkeleton } from "@/src/components/ui/ui";
import { getCurrentUserWithRole } from "@/src/lib/auth";

export const metadata: Metadata = { title: "Notifications" };

async function StudentNotifications() {
  const user = await getCurrentUserWithRole();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "student") {
    redirect("/lecturer/notifications");
  }
  return <NotificationFeed />;
}

export default function NotificationsPage() {
  return (
    <>
      <main className="min-h-screen bg-usted-cream px-4 py-6 pb-28 sm:py-8 sm:pb-28">
        <div className="mx-auto max-w-2xl space-y-5">
          <PageHeader
            back={{ href: "/dashboard", label: "Home" }}
            eyebrow="Updates"
            title="Notifications"
            description="Replies from lecturers, new assignments, grades and certificates."
          />
          <Suspense fallback={<PageSkeleton label="Loading your notifications" />}>
            <StudentNotifications />
          </Suspense>
        </div>
      </main>
      <StudentNav active="home" />
    </>
  );
}
