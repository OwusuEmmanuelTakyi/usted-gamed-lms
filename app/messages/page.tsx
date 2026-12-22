import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/src/components/ui/ui";
import MessagesFrame from "./messages-frame";
import StudentMessagesView from "./messages-view";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <MessagesFrame>
      <Suspense fallback={<PageSkeleton label="Loading your messages" />}>
        <StudentMessagesView conversationId={null} />
      </Suspense>
    </MessagesFrame>
  );
}
