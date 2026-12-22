import ChatWorkspace from "@/src/components/chat/ChatWorkspace";
import { requireRole } from "@/src/lib/auth";

export default async function LecturerMessagesView({
  conversationId,
}: {
  conversationId: string | null;
}) {
  const user = await requireRole(["lecturer", "admin"]);
  return (
    <ChatWorkspace
      viewer="lecturer"
      userId={user.userId}
      activeConversationId={conversationId}
    />
  );
}
