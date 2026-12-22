import type { ReactNode } from "react";
import StudentNav from "@/src/components/StudentNav";

export default function MessagesFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="min-h-screen bg-usted-cream px-4 py-6 pb-28 sm:py-8 sm:pb-28">
        <div className="mx-auto max-w-5xl space-y-4">
          <header>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-usted-burgundy">
              Messages
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-usted-charcoal">
              Talk to your lecturers
            </h1>
          </header>
          {children}
        </div>
      </main>
      <StudentNav active="messages" />
    </>
  );
}
