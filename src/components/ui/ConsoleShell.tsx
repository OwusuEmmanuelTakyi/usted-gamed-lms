import { Suspense, type ReactNode } from "react";
import ConsoleSidebar, {
  ConsoleSidebarView,
  type ConsoleConfig,
} from "./ConsoleSidebar";

// Page frame shared by the admin and lecturer areas: sidebar + main column.
export default function ConsoleShell({
  config,
  children,
}: {
  config: ConsoleConfig;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f7f4ef] lg:flex">
      <a
        href="#console-main"
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold text-usted-burgundy focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      {/* The active link depends on the URL, which isn't known while
          prerendering pages with dynamic params like [courseId]. */}
      <Suspense fallback={<ConsoleSidebarView config={config} path={null} />}>
        <ConsoleSidebar config={config} />
      </Suspense>
      <main
        id="console-main"
        tabIndex={-1}
        className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-10"
      >
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
