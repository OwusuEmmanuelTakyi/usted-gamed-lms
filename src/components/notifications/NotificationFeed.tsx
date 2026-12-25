import { io } from "next/cache";
import { Card, EmptyState } from "@/src/components/ui/ui";
import { requestTimestamp } from "@/src/lib/chat";
import { createClient } from "@/src/lib/supabase/server";
import NotificationList, { type NotificationItem } from "./NotificationList";

// Loads the signed-in user's latest notifications. Row Level Security
// limits the query to their own rows.
export default async function NotificationFeed() {
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_notifications")
    .select("id, kind, title, body, link, created_at, read_at")
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    throw new Error("Could not load your notifications. Please try again.");
  }

  const items = data as NotificationItem[];

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="bell"
          title="You're all caught up"
          description="New messages, assignments, grades and certificates will show up here."
        />
      </Card>
    );
  }

  return <NotificationList items={items} now={requestTimestamp()} />;
}
