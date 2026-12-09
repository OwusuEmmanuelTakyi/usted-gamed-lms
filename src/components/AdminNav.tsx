import Link from "next/link";

type AdminNavProps = {
  active: "overview" | "users" | "courses";
};

const tabs: {
  id: AdminNavProps["active"];
  label: string;
  href: string;
}[] = [
  { id: "overview", label: "Overview", href: "/admin" },
  { id: "users", label: "Users", href: "/admin/users" },
  { id: "courses", label: "Courses", href: "/admin/courses" },
];

export default function AdminNav({ active }: AdminNavProps) {
  return (
    <nav
      aria-label="Admin navigation"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2">
          {tabs.map((tab) => {
            const isActive = active === tab.id;

            return (
              <Link
                key={tab.id}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-12 items-center rounded-xl px-5 py-3 text-sm font-bold motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy ${
                  isActive
                    ? "bg-usted-burgundy text-white shadow-sm"
                    : "bg-white text-gray-700 hover:bg-usted-cream"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>
      <Link
        href="/dashboard"
        className="inline-flex min-h-12 shrink-0 items-center rounded-xl border border-usted-burgundy/20 bg-white px-4 py-3 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
      >
        ← Dashboard
      </Link>
    </nav>
  );
}
