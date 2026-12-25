"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createClient } from "@/src/lib/supabase/client";
import { Icon } from "./icons";

// Live count of unread notifications for the signed-in user.
export function useNotificationCount(): number {
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function refresh() {
      const { data, error } = await supabase.rpc("get_course_notification_count");
      if (!cancelled && !error && typeof data === "number") {
        setCount(data);
      }
    }

    void refresh();
    // Row Level Security means we only hear about our own notifications.
    const channel = supabase
      .channel(`notification-count-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "course_notifications" },
        () => void refresh(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [pathname]);

  return count;
}

function CountBubble({ count, tone }: { count: number; tone: "gold" | "burgundy" }) {
  if (count === 0) {
    return null;
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
        tone === "gold"
          ? "bg-usted-gold text-usted-burgundy-deep"
          : "bg-usted-burgundy text-white"
      }`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function LiveCount({ tone }: { tone: "gold" | "burgundy" }) {
  const count = useNotificationCount();
  return (
    <>
      <CountBubble count={count} tone={tone} />
      {count > 0 && (
        <span className="sr-only">
          {count} unread {count === 1 ? "notification" : "notifications"}
        </span>
      )}
    </>
  );
}

// Badge for nav items. Brings its own Suspense boundary for usePathname.
export function NotificationCount({ tone = "gold" }: { tone?: "gold" | "burgundy" }) {
  return (
    <span className="ml-auto">
      <Suspense fallback={null}>
        <LiveCount tone={tone} />
      </Suspense>
    </span>
  );
}

function LiveBell({ href }: { href: string }) {
  const count = useNotificationCount();
  const label =
    count === 0
      ? "Notifications"
      : `Notifications, ${count} unread`;

  return (
    <Link
      href={href}
      aria-label={label}
      title="Notifications"
      className="relative grid h-11 w-11 place-items-center rounded-full bg-white text-usted-burgundy shadow-sm motion-safe:transition-colors hover:bg-usted-burgundy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
    >
      <Icon name="bell" className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1">
          <CountBubble count={count} tone="burgundy" />
        </span>
      )}
    </Link>
  );
}

// Round bell button for page headers.
export default function NotificationBell({ href = "/notifications" }: { href?: string }) {
  return (
    <Suspense
      fallback={
        <Link
          href={href}
          aria-label="Notifications"
          className="grid h-11 w-11 place-items-center rounded-full bg-white text-usted-burgundy shadow-sm"
        >
          <Icon name="bell" className="h-5 w-5" />
        </Link>
      }
    >
      <LiveBell href={href} />
    </Suspense>
  );
}
