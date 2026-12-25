import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import VerifyForm from "./verify-form";

export const metadata: Metadata = {
  title: "Check a certificate",
  description: "Confirm that a USTED LearnAI course certificate is genuine.",
};

export default function VerifyPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-usted-cream px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="mx-auto block w-fit rounded-xl bg-white px-2 py-1 shadow-sm">
          <Image
            src="/usted-learnai-logo.svg"
            alt="USTED LearnAI home"
            width={520}
            height={128}
            className="h-11 w-auto"
          />
        </Link>
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-usted-charcoal">
            Check a certificate
          </h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            Enter the ID printed at the bottom of a USTED LearnAI certificate to confirm
            who it was issued to and for which course.
          </p>
          <div className="mt-6">
            <VerifyForm />
          </div>
        </section>
      </div>
    </main>
  );
}
