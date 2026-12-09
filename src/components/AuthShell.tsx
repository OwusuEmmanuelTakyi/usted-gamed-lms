import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
};

export default function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="min-h-screen bg-usted-cream p-3 sm:p-6 lg:flex lg:items-center lg:justify-center">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-xl lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative flex min-h-56 flex-col justify-between overflow-hidden bg-gradient-to-br from-usted-burgundy-deep to-usted-burgundy p-6 text-white sm:min-h-64 sm:p-8 lg:min-h-[42rem] lg:p-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full border-[28px] border-white/5" />
          <Link
            href="/"
            aria-label="USTED home"
            className="relative z-10 inline-flex w-fit rounded-xl bg-white p-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-usted-gold"
          >
            <Image
              src="/usted-learnai-logo.svg"
              alt="USTED LearnAI"
              width={520}
              height={128}
              className="h-12 w-auto"
            />
          </Link>

          <div className="relative z-10 mt-7 max-w-lg lg:mt-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-usted-gold">
              Learning hub
            </p>
            <h2 className="mt-2 text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">
              Learn practical skills. Build your future.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/85 sm:text-base">
              A welcoming space to learn at your pace, practise new ideas, and
              see how far you have come.
            </p>
            <ul
              aria-label="Learning hub benefits"
              className="mt-7 hidden gap-3 text-sm text-white/90 lg:grid"
            >
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-usted-gold">
                  1
                </span>
                Clear lessons and manageable steps
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-usted-gold">
                  2
                </span>
                Quick quizzes to practise as you learn
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-usted-gold">
                  3
                </span>
                Progress, streaks, and badges to celebrate
              </li>
            </ul>
          </div>

          <p className="relative z-10 mt-5 hidden text-xs text-white/70 lg:block">
            Akenten Appiah-Menka University of Skills Training and
            Entrepreneurial Development
          </p>
        </aside>

        <section className="flex items-center justify-center p-5 sm:p-8 lg:p-12">
          {children}
        </section>
      </div>
    </main>
  );
}
