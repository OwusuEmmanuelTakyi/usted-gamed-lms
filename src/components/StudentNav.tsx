import Link from "next/link";
import { Icon, type IconName } from "@/src/components/ui/icons";
import UnreadBadge from "@/src/components/ui/UnreadBadge";

type StudentNavProps = {
  active: "home" | "courses" | "messages" | "ranks" | "profile";
};

const tabs: {
  key: StudentNavProps["active"];
  label: string;
  href: string;
  icon: IconName;
}[] = [
  { key: "home", label: "Home", href: "/dashboard", icon: "home" },
  { key: "courses", label: "Courses", href: "/courses", icon: "book" },
  { key: "messages", label: "Messages", href: "/messages", icon: "message" },
  { key: "ranks", label: "Ranks", href: "/leaderboard", icon: "sparkles" },
  { key: "profile", label: "Profile", href: "/profile", icon: "user" },
];

export default function StudentNav({ active }: StudentNavProps) {
  return (
    <nav
      aria-label="Student navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(48,45,49,0.08)]"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-5">
        {tabs.map((tab) => {
          const isActive = active === tab.key;

          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative mx-1 my-1 flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy sm:text-xs ${
                  isActive
                    ? "bg-usted-burgundy text-white shadow-sm"
                    : "text-gray-600 hover:bg-usted-cream hover:text-usted-burgundy"
                }`}
              >
                <Icon name={tab.icon} className="h-5 w-5" />
                {tab.label}
                {tab.key === "messages" && (
                  <span className="absolute right-2 top-1.5">
                    <UnreadBadge tone={isActive ? "gold" : "burgundy"} />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
