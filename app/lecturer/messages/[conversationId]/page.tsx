import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/src/components/ui/ui";
import LecturerMessagesView from "../lecturer-messages-view";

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
  return <LecturerMessagesView conversationId={conversationId} />;
}

export default function LecturerConversationPage({
  params,
}: PageProps<"/lecturer/messages/[conversationId]">) {
  return (
    <Suspense fallback={<PageSkeleton label="Loading the conversation" />}>
      <Conversation params={params} />
    </Suspense>
  );
}
