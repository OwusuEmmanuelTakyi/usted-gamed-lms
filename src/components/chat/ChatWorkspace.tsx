import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/src/components/ui/icons";
import { Avatar, Card } from "@/src/components/ui/ui";
import {
  chatBasePath,
  inboxTime,
  requestTimestamp,
  type ChatMessage,
  type ChatViewer,
  type ConversationSummary,
} from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";
import ChatThread from "./ChatThread";

const MESSAGE_LIMIT = 200;

function otherParty(conversation: ConversationSummary, viewer: ChatViewer) {
  return viewer === "student"
    ? { id: conversation.lecturer_id, name: conversation.lecturer_name }
    : { id: conversation.student_id, name: conversation.student_name };
}

function ConversationList({
  conversations,
  viewer,
  userId,
  activeId,
  now,
}: {
  conversations: ConversationSummary[];
  viewer: ChatViewer;
  userId: string;
  activeId: string | null;
  now: number;
}) {
  const basePath = chatBasePath(viewer);

  if (conversations.length === 0) {
    return (
      <div className="px-5 py-10 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-usted-cream text-usted-burgundy">
          <Icon name="message" className="h-6 w-6" />
        </span>
        <p className="mt-3 font-semibold text-usted-charcoal">No conversations yet</p>
        <p className="mt-1 text-sm text-stone-600">
          {viewer === "student"
            ? "Pick a course below to message its lecturer."
            : "When a student messages you, it will appear here. You can also start one from a course's Students page."}
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-stone-100">
      {conversations.map((conversation) => {
        const other = otherParty(conversation, viewer);
        const active = conversation.conversation_id === activeId;
        const unread = conversation.unread_count > 0;
        const preview = conversation.last_message
          ? `${conversation.last_sender_id === userId ? "You: " : ""}${conversation.last_message}`
          : "No messages yet";

        return (
          <li key={conversation.conversation_id}>
            <Link
              href={`${basePath}/${conversation.conversation_id}`}
              aria-current={active ? "page" : undefined}
              className={`relative flex gap-3 px-4 py-3.5 motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-usted-burgundy ${
                active ? "bg-usted-burgundy/[0.06]" : "hover:bg-stone-50"
              }`}
            >
              {active && (
                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-usted-burgundy" />
              )}
              <Avatar name={other.name} seed={other.id} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={`truncate text-sm ${unread ? "font-bold" : "font-semibold"} text-usted-charcoal`}
                  >
                    {other.name}
                  </span>
                  <time
                    dateTime={conversation.last_message_at}
                    className={`shrink-0 text-xs ${unread ? "font-semibold text-usted-burgundy" : "text-stone-500"}`}
                    suppressHydrationWarning
                  >
                    {inboxTime(conversation.last_message_at, now)}
                  </time>
                </span>
                <span className="block truncate text-xs font-medium text-usted-burgundy/80">
                  {conversation.course_title}
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span
                    className={`truncate text-sm ${unread ? "font-medium text-usted-charcoal" : "text-stone-500"}`}
                  >
                    {preview}
                  </span>
                  {unread && (
                    <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-usted-burgundy px-1.5 text-xs font-bold text-white">
                      {conversation.unread_count}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// Inbox + open conversation. On phones only one of the two is shown.
export default async function ChatWorkspace({
  viewer,
  userId,
  activeConversationId,
  listFooter,
  heightClass = "h-[calc(100dvh-13rem)] lg:h-[calc(100dvh-10rem)]",
}: {
  viewer: ChatViewer;
  userId: string;
  activeConversationId: string | null;
  listFooter?: ReactNode;
  heightClass?: string;
}) {
  await io();
  const now = requestTimestamp();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_course_conversations", {
    p_conversation_id: null,
  });

  if (error) {
    throw new Error(`Could not load your messages: ${error.message}`);
  }

  const conversations = (data ?? []) as ConversationSummary[];
  const active = activeConversationId
    ? conversations.find((item) => item.conversation_id === activeConversationId)
    : null;

  if (activeConversationId && !active) {
    notFound();
  }

  let messages: ChatMessage[] = [];
  if (active) {
    const { data: rows, error: messagesError } = await supabase
      .from("course_messages")
      .select("id, conversation_id, sender_id, body, created_at, read_at")
      .eq("conversation_id", active.conversation_id)
      .order("created_at", { ascending: false })
      .limit(MESSAGE_LIMIT);

    if (messagesError) {
      throw new Error("Could not load this conversation. Please try again.");
    }
    messages = ((rows ?? []) as ChatMessage[]).reverse();
  }

  const basePath = chatBasePath(viewer);
  const other = active ? otherParty(active, viewer) : null;

  return (
    <Card
      as="div"
      className={`grid min-h-[28rem] overflow-hidden lg:grid-cols-[20rem_1fr] ${heightClass}`}
    >
      {/* Inbox */}
      <section
        aria-label="Conversations"
        className={`min-h-0 flex-col border-stone-200 lg:flex lg:border-r ${active ? "hidden" : "flex"}`}
      >
        <div className="border-b border-stone-100 px-4 py-3">
          <h2 className="text-sm font-bold text-usted-charcoal">Conversations</h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ConversationList
            conversations={conversations}
            viewer={viewer}
            userId={userId}
            activeId={active?.conversation_id ?? null}
            now={now}
          />
          {listFooter}
        </div>
      </section>

      {/* Thread */}
      {active && other ? (
        <section aria-label={`Chat with ${other.name}`} className="flex min-h-0 flex-col">
          <header className="flex items-center gap-3 border-b border-stone-200 px-3 py-3 sm:px-5">
            <Link
              href={basePath}
              aria-label="Back to conversations"
              className="grid h-10 w-10 place-items-center rounded-lg text-stone-600 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy lg:hidden"
            >
              <Icon name="arrowLeft" className="h-5 w-5" />
            </Link>
            <Avatar name={other.name} seed={other.id} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-bold text-usted-charcoal">{other.name}</h1>
              <p className="truncate text-xs text-stone-500">
                {viewer === "student" ? "Lecturer" : "Student"}
                {viewer === "lecturer" && active.student_number && (
                  <span className="font-mono"> · {active.student_number}</span>
                )}
                {" · "}
                {active.course_title}
              </p>
            </div>
            <Link
              href={
                viewer === "student"
                  ? `/courses/${active.course_id}`
                  : `/lecturer/courses/${active.course_id}/students`
              }
              className="hidden min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-usted-burgundy hover:bg-usted-burgundy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy sm:inline-flex"
            >
              <Icon name="book" className="h-4 w-4" />
              {viewer === "student" ? "Open course" : "Course roster"}
            </Link>
          </header>
          <ChatThread
            key={active.conversation_id}
            conversationId={active.conversation_id}
            currentUserId={userId}
            viewer={viewer}
            otherName={other.name}
            otherId={other.id}
            initialMessages={messages}
            now={now}
          />
        </section>
      ) : (
        <div className="hidden flex-col items-center justify-center bg-stone-50/60 p-8 text-center lg:flex">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-usted-burgundy shadow-sm">
            <Icon name="message" className="h-7 w-7" />
          </span>
          <p className="mt-4 font-semibold text-usted-charcoal">Choose a conversation</p>
          <p className="mt-1 max-w-xs text-sm text-stone-600">
            Select someone on the left to read and reply to their messages.
          </p>
        </div>
      )}
    </Card>
  );
}
