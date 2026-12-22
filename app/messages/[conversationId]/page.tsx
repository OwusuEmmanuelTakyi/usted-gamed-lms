import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/src/components/ui/ui";
import MessagesFrame from "../messages-frame";
import StudentMessagesView from "../messages-view";

export const metadata: Metadata = { title: "Messages" };

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function Conversation({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  if (!uuidPattern.test(conversationId)) {
    notFound();
  }
  return <StudentMessagesView conversationId={conversationId} />;
}

export default function ConversationPage({
  params,
}: PageProps<"/messages/[conversationId]">) {
  return (
    <MessagesFrame>
      <Suspense fallback={<PageSkeleton label="Loading the conversation" />}>
        <Conversation params={params} />
      </Suspense>
    </MessagesFrame>
  );
}
