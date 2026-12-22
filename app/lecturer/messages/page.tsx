import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, PageSkeleton } from "@/src/components/ui/ui";
import LecturerMessagesView from "./lecturer-messages-view";

export const metadata: Metadata = { title: "Messages" };

export default function LecturerMessagesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Messages"
        title="Student messages"
        description="Questions from students in your courses. Replies appear for them instantly."
      />
      <Suspense fallback={<PageSkeleton label="Loading your messages" />}>
        <LecturerMessagesView conversationId={null} />
      </Suspense>
    </div>
  );
}
