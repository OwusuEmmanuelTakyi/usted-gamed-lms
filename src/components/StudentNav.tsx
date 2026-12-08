import Link from "next/link";

type StudentNavProps = {
  active: "home" | "courses" | "ranks" | "profile";
};

const tabs = [
  { key: "home", label: "Home", href: "/dashboard" },
  { key: "courses", label: "Courses", href: "/courses" },
  { key: "ranks", label: "Ranks", href: "/leaderboard" },
  { key: "profile", label: "Profile", href: "/profile" },
] as const;

export default function StudentNav({ active }: StudentNavProps) {
  return (
    <nav
      aria-label="Student navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(48,45,49,0.08)]"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4">
        {tabs.map((tab) => {
          const isActive = active === tab.key;

          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`mx-1 my-1 flex min-h-14 items-center justify-center rounded-xl px-3 text-sm font-semibold motion-safe:transition-colors ${
                isActive
                  ? "bg-usted-burgundy text-white shadow-sm"
                  : "text-gray-600 hover:bg-usted-cream hover:text-usted-burgundy"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
