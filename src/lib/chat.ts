// Shared chat types and formatting. Times are always shown in Ghana time so
// the server-rendered HTML and the browser agree.

export type ChatViewer = "student" | "lecturer";

export type ConversationSummary = {
  conversation_id: string;
  course_id: string;
  course_title: string;
  student_id: string;
  student_name: string;
  student_number: string | null;
  lecturer_id: string;
  lecturer_name: string;
  last_message: string | null;
  last_sender_id: string | null;
  last_message_at: string;
  unread_count: number;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

export const MESSAGE_MAX_LENGTH = 2000;
export const TIME_ZONE = "Africa/Accra";

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

const shortDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
});

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function dayKey(value: string | number): string {
  return dayKeyFormat.format(new Date(value));
}

export function formatTime(value: string): string {
  return timeFormat.format(new Date(value));
}

function daysBetween(fromKey: string, toKey: string): number {
  return Math.round(
    (Date.parse(`${toKey}T00:00:00Z`) - Date.parse(`${fromKey}T00:00:00Z`)) /
      86_400_000,
  );
}

// "Today", "Yesterday" or a full date, for the separators in a thread.
export function dayLabel(value: string, now: number): string {
  const diff = daysBetween(dayKey(value), dayKey(now));
  if (diff === 0) {
    return "Today";
  }
  if (diff === 1) {
    return "Yesterday";
  }
  return longDateFormat.format(new Date(value));
}

// Compact time for inbox rows: "14:05", "Yesterday" or "3 Dec".
export function inboxTime(value: string, now: number): string {
  const diff = daysBetween(dayKey(value), dayKey(now));
  if (diff === 0) {
    return formatTime(value);
  }
  if (diff === 1) {
    return "Yesterday";
  }
  return shortDateFormat.format(new Date(value));
}

export function chatBasePath(viewer: ChatViewer): string {
  return viewer === "lecturer" ? "/lecturer/messages" : "/messages";
}

// Call only after `await io()` in a Server Component, so it runs per request.
export function requestTimestamp(): number {
  return Date.now();
}
