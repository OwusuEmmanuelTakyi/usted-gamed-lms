import Link from "next/link";

type StudentNavProps = {
  active: "home" | "courses" | "ranks";
};

const tabs = [
  { key: "home", label: "Home", href: "/dashboard" },
  { key: "courses", label: "Courses", href: "/courses" },
  { key: "ranks", label: "Ranks", href: "/leaderboard" },
] as const;

export default function StudentNav({ active }: StudentNavProps) {
  return (
    <nav
      aria-label="Student navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-xl grid-cols-3">
        {tabs.map((tab) => {
          const isActive = active === tab.key;

          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-16 items-center justify-center px-3 text-sm font-semibold ${
                isActive
                  ? "bg-blue-50 text-blue-800"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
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
