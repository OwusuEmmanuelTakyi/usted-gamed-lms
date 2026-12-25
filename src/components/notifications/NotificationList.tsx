"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles, Card } from "@/src/components/ui/ui";
import { Icon, type IconName } from "@/src/components/ui/icons";
import { inboxTime } from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/client";

export type NotificationItem = {
  id: string;
  kind:
    | "message"
    | "assignment_new"
    | "assignment_submitted"
    | "assignment_graded"
    | "certificate";
  title: string;
  body: string | null;
  link: string | null;
  created_at: string;
  read_at: string | null;
};

const kindStyle: Record<NotificationItem["kind"], { icon: IconName; tone: string }> = {
  message: { icon: "message", tone: "bg-sky-50 text-sky-700" },
  assignment_new: { icon: "clipboard", tone: "bg-usted-burgundy/10 text-usted-burgundy" },
  assignment_submitted: { icon: "upload", tone: "bg-violet-50 text-violet-700" },
  assignment_graded: { icon: "check", tone: "bg-emerald-50 text-emerald-700" },
  certificate: { icon: "award", tone: "bg-usted-gold/25 text-[#6b5200]" },
};

export default function NotificationList({
  items,
  now,
}: {
  items: NotificationItem[];
  now: number;
}) {
  const router = useRouter();
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isUnread = (item: NotificationItem) =>
    item.read_at === null && !readIds.has(item.id);
  const unread = items.filter(isUnread);
  const earlier = items.filter((item) => !isUnread(item));

  function markRead(ids: string[] | null) {
    const supabase = createClient();
    setError(null);
    setReadIds((current) => {
      const next = new Set(current);
      for (const id of ids ?? items.map((item) => item.id)) {
        next.add(id);
      }
      return next;
    });
    return supabase
      .rpc("mark_course_notifications_read", { p_ids: ids })
      .then(({ error: rpcError }) => {
        if (rpcError) {
          setError("Could not update your notifications. Please try again.");
        }
      });
  }

  function markAll() {
    startTransition(async () => {
      await markRead(null);
      router.refresh();
    });
  }

  function renderItem(item: NotificationItem) {
    const style = kindStyle[item.kind] ?? kindStyle.message;
    const unreadNow = isUnread(item);
    const content = (
      <>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${style.tone}`}
        >
          <Icon name={style.icon} className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-3">
            <span
              className={`wrap-break-word text-sm ${unreadNow ? "font-bold text-usted-charcoal" : "font-semibold text-stone-700"}`}
            >
              {item.title}
            </span>
            <time
              dateTime={item.created_at}
              className="shrink-0 text-xs tabular-nums text-stone-500"
            >
              {inboxTime(item.created_at, now)}
            </time>
          </span>
          {item.body && (
            <span className="mt-0.5 line-clamp-2 block text-sm text-stone-600">
              {item.body}
            </span>
          )}
        </span>
        {unreadNow && (
          <span
            aria-label="Unread"
            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-usted-burgundy"
          />
        )}
      </>
    );
    const rowClass = `flex items-start gap-3 px-4 py-3.5 sm:px-5 ${
      unreadNow ? "bg-usted-burgundy/3" : ""
    }`;

    return (
      <li key={item.id} className="border-b border-stone-100 last:border-b-0">
        {item.link ? (
          <Link
            href={item.link}
            onClick={() => {
              if (unreadNow) {
                void markRead([item.id]);
              }
            }}
            className={`${rowClass} motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-usted-burgundy`}
          >
            {content}
          </Link>
        ) : (
          <div className={rowClass}>{content}</div>
        )}
      </li>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600" aria-live="polite">
          {unread.length === 0
            ? "No unread notifications."
            : `${unread.length} unread`}
        </p>
        {unread.length > 0 && (
          <button
            type="button"
            onClick={markAll}
            disabled={pending}
            className={buttonStyles.secondary}
          >
            <Icon name="check" className="h-4 w-4" />
            {pending ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      {unread.length > 0 && (
        <Card aria-labelledby="new-notifications">
          <h2
            id="new-notifications"
            className="border-b border-stone-100 px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-usted-burgundy sm:px-5"
          >
            New
          </h2>
          <ul>{unread.map(renderItem)}</ul>
        </Card>
      )}

      {earlier.length > 0 && (
        <Card aria-labelledby="earlier-notifications">
          <h2
            id="earlier-notifications"
            className="border-b border-stone-100 px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-stone-500 sm:px-5"
          >
            Earlier
          </h2>
          <ul>{earlier.map(renderItem)}</ul>
        </Card>
      )}
    </div>
  );
}
