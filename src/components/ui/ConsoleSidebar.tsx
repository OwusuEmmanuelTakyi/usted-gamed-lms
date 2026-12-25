"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";
import UnreadBadge from "./UnreadBadge";
import { NotificationCount } from "./NotificationBell";

// Plain data (no functions) so a Server Component layout can pass it in.
export type ConsoleNavItem = {
  href: string;
  label: string;
  icon: IconName;
  match: "exact" | "prefix";
  exclude?: string[];
  badge?: "unread" | "notifications";
};

export type ConsoleFooterLink = {
  href: string;
  label: string;
  icon: IconName;
  download?: boolean;
};

export type ConsoleConfig = {
  subtitle: string;
  homeHref: string;
  sectionLabel: string;
  items: ConsoleNavItem[];
  footer: ConsoleFooterLink[];
};

function isActive(item: ConsoleNavItem, path: string | null): boolean {
  if (path === null) {
    return false;
  }
  if (item.exclude?.some((excluded) => path.startsWith(excluded))) {
    return false;
  }
  return item.match === "exact"
    ? path === item.href
    : path === item.href || path.startsWith(`${item.href}/`);
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-gold";

function Brand({ href, subtitle }: { href: string; subtitle: string }) {
  return (
    <Link href={href} className={`flex items-center gap-3 rounded-xl ${focusRing}`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-usted-gold font-black text-usted-burgundy-deep">
        U
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold text-white">USTED LearnAI</span>
        <span className="block text-xs font-medium text-white/60">{subtitle}</span>
      </span>
    </Link>
  );
}

function FooterLink({ link, compact }: { link: ConsoleFooterLink; compact?: boolean }) {
  const className = compact
    ? `inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-white/80 hover:text-white ${focusRing}`
    : `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 motion-safe:transition-colors hover:bg-white/8 hover:text-white ${focusRing}`;
  const icon = (
    <Icon name={link.icon} className={compact ? "h-4 w-4" : "h-5 w-5 text-white/60"} />
  );

  return link.download ? (
    <a href={link.href} download className={className}>
      {icon}
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {icon}
      {link.label}
    </Link>
  );
}

// The nav itself, without reading the URL. Used as the Suspense fallback
// while the pathname is resolved, and by the live sidebar below.
export function ConsoleSidebarView({
  config,
  path,
}: {
  config: ConsoleConfig;
  path: string | null;
}) {
  return (
    <>
      {/* Desktop: fixed sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-usted-burgundy-deep px-4 py-6 lg:flex">
        <div className="px-2">
          <Brand href={config.homeHref} subtitle={config.subtitle} />
        </div>

        <nav aria-label={config.subtitle} className="mt-8 flex-1">
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-white/50">
            {config.sectionLabel}
          </p>
          <ul className="mt-2 space-y-1">
            {config.items.map((item) => {
              const active = isActive(item, path);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold motion-safe:transition-colors ${focusRing} ${
                      active
                        ? "bg-white/12 text-white"
                        : "text-white/75 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-usted-gold"
                      />
                    )}
                    <Icon
                      name={item.icon}
                      className={`h-5 w-5 ${active ? "text-usted-gold" : "text-white/60 group-hover:text-white"}`}
                    />
                    {item.label}
                    {item.badge === "unread" && <UnreadBadge />}
                    {item.badge === "notifications" && <NotificationCount />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-1 border-t border-white/10 pt-4">
          {config.footer.map((link) => (
            <FooterLink key={link.href} link={link} />
          ))}
        </div>
      </aside>

      {/* Phones and tablets: top bar with every section visible */}
      <div className="sticky top-0 z-20 bg-usted-burgundy-deep px-4 pt-3 shadow-sm lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Brand href={config.homeHref} subtitle={config.subtitle} />
          {config.footer
            .filter((link) => !link.download)
            .slice(-1)
            .map((link) => (
              <FooterLink key={link.href} link={link} compact />
            ))}
        </div>
        <nav aria-label={config.subtitle} className="-mx-4 mt-2 overflow-x-auto px-4">
          <ul className="flex w-max gap-1">
            {config.items.map((item) => {
              const active = isActive(item, path);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold ${focusRing} ${
                      active
                        ? "border-usted-gold text-white"
                        : "border-transparent text-white/70 hover:text-white"
                    }`}
                  >
                    <Icon name={item.icon} className="h-4 w-4" />
                    {item.label}
                    {item.badge === "unread" && <UnreadBadge />}
                    {item.badge === "notifications" && <NotificationCount />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </>
  );
}

export default function ConsoleSidebar({ config }: { config: ConsoleConfig }) {
  const path = usePathname();
  return <ConsoleSidebarView config={config} path={path} />;
}
