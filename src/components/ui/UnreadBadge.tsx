"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createClient } from "@/src/lib/supabase/client";

// Live count of unread chat messages for the signed-in user.
export function useUnreadCount(): number {
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function refresh() {
      const { data, error } = await supabase.rpc("get_course_unread_count");
      if (!cancelled && !error && typeof data === "number") {
        setCount(data);
      }
    }

    void refresh();
    // Row Level Security means we only hear about our own conversations.
    const channel = supabase
      .channel(`unread-badge-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "course_messages" },
        () => void refresh(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
    // Re-check after navigating, e.g. after reading a conversation.
  }, [pathname]);

  return count;
}

function LiveUnreadBadge({ tone }: { tone: "gold" | "burgundy" }) {
  const count = useUnreadCount();
  if (count === 0) {
    return null;
  }

  return (
    <span
      className={`ml-auto inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
        tone === "gold"
          ? "bg-usted-gold text-usted-burgundy-deep"
          : "bg-usted-burgundy text-white"
      }`}
    >
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread {count === 1 ? "message" : "messages"}</span>
    </span>
  );
}

// usePathname needs a Suspense boundary on pages with dynamic params, and
// this badge sits in navs outside any boundary, so it brings its own.
export default function UnreadBadge({
  tone = "gold",
}: {
  tone?: "gold" | "burgundy";
}) {
  return (
    <Suspense fallback={null}>
      <LiveUnreadBadge tone={tone} />
    </Suspense>
  );
}
