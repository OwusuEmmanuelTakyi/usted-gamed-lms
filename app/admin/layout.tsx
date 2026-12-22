import ConsoleShell from "@/src/components/ui/ConsoleShell";
import type { ConsoleConfig } from "@/src/components/ui/ConsoleSidebar";

const adminConsole: ConsoleConfig = {
  subtitle: "Admin console",
  homeHref: "/admin",
  sectionLabel: "Manage",
  items: [
    { href: "/admin", label: "Overview", icon: "overview", match: "exact" },
    {
      href: "/admin/users",
      label: "Users",
      icon: "users",
      match: "prefix",
      exclude: ["/admin/users/new"],
    },
    { href: "/admin/users/new", label: "Add account", icon: "userPlus", match: "exact" },
    { href: "/admin/courses", label: "Courses", icon: "book", match: "prefix" },
  ],
  footer: [
    {
      href: "/admin/export/students",
      label: "Export students (CSV)",
      icon: "download",
      download: true,
    },
    { href: "/dashboard", label: "Back to the app", icon: "home" },
  ],
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <ConsoleShell config={adminConsole}>{children}</ConsoleShell>;
}
