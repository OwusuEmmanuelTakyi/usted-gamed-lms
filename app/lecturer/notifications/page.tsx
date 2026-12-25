import type { Metadata } from "next";
import { Suspense } from "react";
import NotificationFeed from "@/src/components/notifications/NotificationFeed";
import { PageHeader, PageSkeleton } from "@/src/components/ui/ui";
import { requireRole } from "@/src/lib/auth";

export const metadata: Metadata = { title: "Notifications" };

async function LecturerNotifications() {
  await requireRole(["lecturer", "admin"]);
  return <NotificationFeed />;
}

export default function LecturerNotificationsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="Student messages and new work waiting to be graded."
      />
      <Suspense fallback={<PageSkeleton label="Loading your notifications" />}>
        <LecturerNotifications />
      </Suspense>
    </div>
  );
}
