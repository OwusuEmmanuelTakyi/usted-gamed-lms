import Link from "next/link";
import type { HTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./icons";

// Shared building blocks for the admin area, so every page looks and
// behaves the same way (consistency, recognition over recall).

export type UserRole = "student" | "lecturer" | "admin";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy";

export const buttonStyles = {
  primary: `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-usted-burgundy px-4 py-2 text-sm font-semibold text-white shadow-sm motion-safe:transition-colors hover:bg-usted-burgundy-deep disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`,
  secondary: `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-usted-charcoal shadow-sm motion-safe:transition-colors hover:border-usted-burgundy/40 hover:bg-usted-cream disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`,
  ghost: `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-usted-burgundy motion-safe:transition-colors hover:bg-usted-burgundy/5 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`,
  danger: `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-red-700 motion-safe:transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700`,
  dangerSolid: `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm motion-safe:transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700`,
} as const;

export const inputStyles =
  "min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-usted-charcoal shadow-sm outline-none placeholder:text-stone-400 motion-safe:transition-colors focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10 disabled:opacity-60";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  back,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="space-y-3">
      {back && (
        <Link
          href={back.href}
          className={`-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-stone-600 hover:text-usted-burgundy ${focusRing}`}
        >
          <Icon name="arrowLeft" className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-usted-burgundy">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-usted-charcoal sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-stone-600 sm:text-base">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Card({
  children,
  className = "",
  as: Tag = "section",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={`rounded-2xl border border-stone-200/80 bg-white shadow-[0_1px_2px_rgba(48,45,49,0.04)] ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  id,
  title,
  description,
  action,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
      <div>
        <h2 id={id} className="text-base font-bold text-usted-charcoal">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-sm text-stone-600">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "burgundy",
}: {
  label: string;
  value: number | string;
  icon: IconName;
  hint?: string;
  tone?: "burgundy" | "gold" | "green" | "stone";
}) {
  const tones = {
    burgundy: "bg-usted-burgundy/10 text-usted-burgundy",
    gold: "bg-usted-gold/25 text-[#6b5200]",
    green: "bg-emerald-50 text-emerald-700",
    stone: "bg-stone-100 text-stone-700",
  } as const;

  return (
    <Card as="div" className="p-5">
      <div className="flex items-start justify-between gap-3">
        <dt className="text-sm font-medium text-stone-600">{label}</dt>
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}
        >
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
      </div>
      <dd className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-usted-charcoal">
        {typeof value === "number" ? value.toLocaleString() : value}
      </dd>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </Card>
  );
}

const roleBadgeStyles: Record<UserRole, string> = {
  student: "bg-sky-50 text-sky-800 ring-sky-200",
  lecturer: "bg-usted-gold/20 text-[#5c4600] ring-usted-gold/60",
  admin: "bg-usted-burgundy/10 text-usted-burgundy ring-usted-burgundy/25",
};

const roleIcons: Record<UserRole, IconName> = {
  student: "graduation",
  lecturer: "book",
  admin: "shield",
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${roleBadgeStyles[role]}`}
    >
      <Icon name={roleIcons[role]} className="h-3.5 w-3.5" />
      {role}
    </span>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "green" | "stone" | "amber" | "red";
  children: ReactNode;
}) {
  const tones = {
    green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    stone: "bg-stone-100 text-stone-700 ring-stone-200",
    amber: "bg-amber-50 text-amber-900 ring-amber-200",
    red: "bg-red-50 text-red-800 ring-red-200",
  } as const;
  const dots = {
    green: "bg-emerald-500",
    stone: "bg-stone-400",
    amber: "bg-amber-500",
    red: "bg-red-500",
  } as const;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dots[tone]}`} />
      {children}
    </span>
  );
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

const avatarTones = [
  "bg-usted-burgundy/10 text-usted-burgundy",
  "bg-usted-gold/25 text-[#5c4600]",
  "bg-sky-100 text-sky-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
];

export function Avatar({
  name,
  seed,
  size = "md",
}: {
  name: string;
  seed: string;
  size?: "sm" | "md" | "lg";
}) {
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-16 w-16 text-xl",
  } as const;

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-bold ${sizes[size]} ${avatarTones[hash % avatarTones.length]}`}
    >
      {initialsFor(name)}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-usted-cream text-usted-burgundy">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-4 font-semibold text-usted-charcoal">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-stone-600">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function FormMessage({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (error) {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
      >
        <Icon name="alert" className="mt-0.5 h-4 w-4" />
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p
        role="status"
        className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
      >
        <Icon name="check" className="mt-0.5 h-4 w-4" />
        {success}
      </p>
    );
  }
  return null;
}

// Placeholder shapes shown while a page loads (visibility of system status).
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <div className="h-3 w-24 rounded bg-stone-200 motion-safe:animate-pulse" />
        <div className="h-8 w-64 rounded-lg bg-stone-200 motion-safe:animate-pulse" />
        <div className="h-4 w-96 max-w-full rounded bg-stone-200/70 motion-safe:animate-pulse" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-32 rounded-2xl border border-stone-200 bg-white motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="h-80 rounded-2xl border border-stone-200 bg-white motion-safe:animate-pulse" />
    </div>
  );
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Accra",
  }).format(new Date(value));
}
