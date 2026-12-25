"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "@/src/components/ui/icons";
import { Avatar } from "@/src/components/ui/ui";
import {
  dayKey,
  dayLabel,
  formatTime,
  MESSAGE_MAX_LENGTH,
  type ChatMessage,
  type ChatViewer,
} from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/client";

type LocalMessage = ChatMessage & { status?: "sending" | "failed" };

// Messages from the same person within this gap are grouped together.
const GROUP_GAP_MS = 5 * 60 * 1000;

const studentStarters = [
  "I'm stuck on a lesson and could use a hint.",
  "Could you explain a quiz question?",
  "When will the next lessons be added?",
];

const lecturerStarters = [
  "Hi! How are you finding the course so far?",
  "I noticed you haven't started yet. Need any help?",
  "Great progress this week, keep it up!",
];

export default function ChatThread({
  conversationId,
  currentUserId,
  viewer,
  otherName,
  otherId,
  initialMessages,
  now,
}: {
  conversationId: string;
  currentUserId: string;
  viewer: ChatViewer;
  otherName: string;
  otherId: string;
  initialMessages: ChatMessage[];
  now: number;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<LocalMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [hasUnseenBelow, setHasUnseenBelow] = useState(false);
  const [connection, setConnection] = useState<"live" | "connecting" | "offline">(
    "connecting",
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nearBottomRef = useRef(true);

  const markRead = useCallback(() => {
    void supabase.rpc("mark_course_conversation_read", {
      p_conversation_id: conversationId,
    });
  }, [supabase, conversationId]);

  const scrollToBottom = useCallback((smooth: boolean) => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }
    element.scrollTo({
      top: element.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
    setHasUnseenBelow(false);
  }, []);

  // Start at the newest message.
  useLayoutEffect(() => {
    scrollToBottom(false);
  }, [scrollToBottom]);

  // Mark the other person's messages as read when the thread opens.
  useEffect(() => {
    markRead();
  }, [markRead]);

  // Live updates: new messages and read receipts.
  useEffect(() => {
    const channel = supabase
      .channel(`chat-${conversationId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "course_messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((current) =>
            current.some((message) => message.id === incoming.id)
              ? current.map((message) =>
                  message.id === incoming.id ? incoming : message,
                )
              : [...current, incoming],
          );
          if (incoming.sender_id !== currentUserId) {
            if (nearBottomRef.current && document.visibilityState === "visible") {
              markRead();
            }
            if (!nearBottomRef.current) {
              setHasUnseenBelow(true);
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "course_messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updated = payload.new as ChatMessage;
          setMessages((current) =>
            current.map((message) =>
              message.id === updated.id
                ? { ...message, read_at: updated.read_at }
                : message,
            ),
          );
        },
      )
      .subscribe((status) => {
        setConnection(
          status === "SUBSCRIBED"
            ? "live"
            : status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT"
              ? "offline"
              : "connecting",
        );
      });

    function onVisible() {
      if (document.visibilityState === "visible" && nearBottomRef.current) {
        markRead();
      }
    }
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [supabase, conversationId, currentUserId, markRead]);

  // Follow new messages only if the reader is already at the bottom.
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    const last = messages.at(-1);
    if (!last) {
      return;
    }
    if (nearBottomRef.current || last.sender_id === currentUserId) {
      scrollToBottom(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastId]);

  function onScroll() {
    const element = scrollRef.current;
    if (!element) {
      return;
    }
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    nearBottomRef.current = distance < 80;
    if (nearBottomRef.current && hasUnseenBelow) {
      setHasUnseenBelow(false);
      markRead();
    }
  }

  async function send(body: string, retryId?: string) {
    const text = body.trim();
    if (text === "" || text.length > MESSAGE_MAX_LENGTH) {
      return;
    }

    // The id is made here so the live update and this insert can't duplicate.
    const id = retryId ?? crypto.randomUUID();
    const optimistic: LocalMessage = {
      id,
      conversation_id: conversationId,
      sender_id: currentUserId,
      body: text,
      created_at: new Date().toISOString(),
      read_at: null,
      status: "sending",
    };
    setMessages((current) =>
      retryId
        ? current.map((message) => (message.id === retryId ? optimistic : message))
        : [...current, optimistic],
    );
    if (!retryId) {
      setDraft("");
      textareaRef.current?.focus();
    }

    const { data, error } = await supabase
      .from("course_messages")
      .insert({ id, conversation_id: conversationId, sender_id: currentUserId, body: text })
      .select("id, conversation_id, sender_id, body, created_at, read_at")
      .single();

    setMessages((current) =>
      current.map((message) =>
        message.id === id
          ? error || !data
            ? { ...message, status: "failed" }
            : (data as ChatMessage)
          : message,
      ),
    );
  }

  function removeFailed(id: string) {
    setMessages((current) => current.filter((message) => message.id !== id));
  }

  // Grow the box with its content, up to a limit.
  useLayoutEffect(() => {
    const element = textareaRef.current;
    if (!element) {
      return;
    }
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [draft]);

  const lastOwnSentIndex = messages.findLastIndex(
    (message) => message.sender_id === currentUserId && !message.status,
  );
  const remaining = MESSAGE_MAX_LENGTH - draft.length;
  const canSend = draft.trim() !== "" && remaining >= 0;
  const starters = viewer === "student" ? studentStarters : lecturerStarters;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          role="log"
          aria-live="polite"
          aria-label={`Conversation with ${otherName}`}
          className="absolute inset-0 overflow-y-auto px-4 py-5 sm:px-6"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Avatar name={otherName} seed={otherId} size="lg" />
              <p className="mt-4 font-semibold text-usted-charcoal">
                Start the conversation with {otherName}
              </p>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                {viewer === "student"
                  ? "Ask about lessons, quizzes or anything in this course. Your lecturer will reply here."
                  : "Messages stay in this course chat so you both can find them later."}
              </p>
              <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
                {starters.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => {
                      setDraft(starter);
                      textareaRef.current?.focus();
                    }}
                    className="min-h-9 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-left text-sm text-stone-700 motion-safe:transition-colors hover:border-usted-burgundy/40 hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ol className="space-y-1">
              {messages.map((message, index) => {
                const previous = messages[index - 1];
                const mine = message.sender_id === currentUserId;
                const newDay =
                  !previous || dayKey(previous.created_at) !== dayKey(message.created_at);
                const grouped =
                  !newDay &&
                  previous?.sender_id === message.sender_id &&
                  Date.parse(message.created_at) - Date.parse(previous.created_at) <
                    GROUP_GAP_MS;

                return (
                  <li key={message.id}>
                    {newDay && (
                      <div className="my-4 flex items-center gap-3" role="separator">
                        <span className="h-px flex-1 bg-stone-200" />
                        <span
                          className="text-xs font-semibold text-stone-500"
                          suppressHydrationWarning
                        >
                          {dayLabel(message.created_at, now)}
                        </span>
                        <span className="h-px flex-1 bg-stone-200" />
                      </div>
                    )}
                    <div
                      className={`flex ${mine ? "justify-end" : "justify-start"} ${grouped ? "" : "mt-3"}`}
                    >
                      <div className={`max-w-[85%] sm:max-w-[70%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                        <p className="sr-only">
                          {mine ? "You" : otherName} at {formatTime(message.created_at)}:
                        </p>
                        <div
                          className={`whitespace-pre-wrap wrap-break-word rounded-2xl px-3.5 py-2 text-[15px] leading-6 ${
                            mine
                              ? `bg-usted-burgundy text-white ${grouped ? "rounded-tr-md" : "rounded-br-md"}`
                              : `border border-stone-200 bg-white text-usted-charcoal ${grouped ? "rounded-tl-md" : "rounded-bl-md"}`
                          } ${message.status === "sending" ? "opacity-70" : ""} ${
                            message.status === "failed" ? "ring-2 ring-red-400" : ""
                          }`}
                        >
                          {message.body}
                        </div>
                        <div
                          aria-hidden={message.status ? undefined : true}
                          className="mt-1 flex items-center gap-2 px-1 text-[11px] text-stone-500"
                        >
                          {message.status === "sending" && <span>Sending…</span>}
                          {message.status === "failed" && (
                            <span className="flex items-center gap-2 text-red-700" role="alert">
                              Not sent.
                              <button
                                type="button"
                                onClick={() => void send(message.body, message.id)}
                                className="font-semibold underline"
                              >
                                Retry
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFailed(message.id)}
                                className="font-semibold underline"
                              >
                                Delete
                              </button>
                            </span>
                          )}
                          {!message.status && (
                            <>
                              <time dateTime={message.created_at}>
                                {formatTime(message.created_at)}
                              </time>
                              {mine && index === lastOwnSentIndex && (
                                <span className="flex items-center gap-0.5">
                                  <Icon name="check" className="h-3 w-3" />
                                  {message.read_at ? "Seen" : "Sent"}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {hasUnseenBelow && (
          <button
            type="button"
            onClick={() => {
              scrollToBottom(true);
              markRead();
            }}
            className="absolute bottom-3 left-1/2 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 rounded-full bg-usted-burgundy px-4 text-sm font-semibold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            New messages
            <Icon name="chevronRight" className="h-4 w-4 rotate-90" />
          </button>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) {
            void send(draft);
          }
        }}
        className="border-t border-stone-200 bg-white px-3 py-3 sm:px-4"
      >
        {connection === "offline" && (
          <p className="mb-2 flex items-center gap-1.5 text-xs text-amber-800" role="status">
            <Icon name="alert" className="h-3.5 w-3.5" />
            Live updates paused. New replies will show when you refresh.
          </p>
        )}
        <div className="flex items-end gap-2">
          <label htmlFor={`composer-${conversationId}`} className="sr-only">
            Message {otherName}
          </label>
          <textarea
            id={`composer-${conversationId}`}
            ref={textareaRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (canSend) {
                  void send(draft);
                }
              }
            }}
            rows={1}
            maxLength={MESSAGE_MAX_LENGTH + 200}
            placeholder={`Message ${otherName}`}
            aria-describedby={`composer-hint-${conversationId}`}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-[15px] leading-6 text-usted-charcoal outline-none placeholder:text-stone-400 focus-visible:border-usted-burgundy focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
          />
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-usted-burgundy text-white shadow-sm motion-safe:transition-colors hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:bg-stone-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
          >
            <Icon name="send" className="h-5 w-5" />
          </button>
        </div>
        <p
          id={`composer-hint-${conversationId}`}
          className="mt-1.5 flex justify-between gap-2 px-1 text-[11px] text-stone-500"
        >
          <span className="hidden sm:inline">Enter to send · Shift + Enter for a new line</span>
          {remaining < 200 && (
            <span className={remaining < 0 ? "font-semibold text-red-700" : ""}>
              {remaining < 0
                ? `${-remaining} characters over the limit`
                : `${remaining} characters left`}
            </span>
          )}
        </p>
      </form>
    </div>
  );
}
