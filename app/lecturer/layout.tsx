import ConsoleShell from "@/src/components/ui/ConsoleShell";
import type { ConsoleConfig } from "@/src/components/ui/ConsoleSidebar";

const lecturerConsole: ConsoleConfig = {
  subtitle: "Teaching studio",
  homeHref: "/lecturer",
  sectionLabel: "Teach",
  items: [
    {
      href: "/lecturer",
      label: "My courses",
      icon: "book",
      match: "prefix",
      exclude: [
        "/lecturer/messages",
        "/lecturer/notifications",
        "/lecturer/courses/new",
      ],
    },
    {
      href: "/lecturer/messages",
      label: "Messages",
      icon: "message",
      match: "prefix",
      badge: "unread",
    },
    {
      href: "/lecturer/notifications",
      label: "Notifications",
      icon: "bell",
      match: "exact",
      badge: "notifications",
    },
    { href: "/lecturer/courses/new", label: "New course", icon: "plus", match: "exact" },
  ],
  footer: [
    { href: "/profile", label: "My profile", icon: "user" },
    { href: "/dashboard", label: "Back to the app", icon: "home" },
  ],
};

export default function LecturerLayout({ children }: LayoutProps<"/lecturer">) {
  return <ConsoleShell config={lecturerConsole}>{children}</ConsoleShell>;
}
