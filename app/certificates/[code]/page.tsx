import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/src/components/ui/icons";
import { getSiteUrl } from "@/src/lib/site-url";
import { createClient } from "@/src/lib/supabase/server";
import CertificateActions from "./certificate-actions";

// Public page: anyone with the code can view and check a certificate.
export const metadata: Metadata = {
  title: "Certificate",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ code: string }> };

type Certificate = {
  code: string;
  student_name: string;
  course_title: string;
  lecturer_name: string | null;
  issued_at: string;
};

const CODE = /^USTED-[0-9A-F]{5}-[0-9A-F]{5}$/;

const issuedFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Accra",
});

async function CertificateContent({ params }: PageProps) {
  const { code: rawCode } = await params;
  const code = decodeURIComponent(rawCode).trim().toUpperCase();
  if (!CODE.test(code)) {
    notFound();
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_course_certificate", { p_code: code });
  if (error) {
    throw new Error("Could not check this certificate. Please try again.");
  }
  const certificate = (data as Certificate[] | null)?.[0];
  if (!certificate) {
    notFound();
  }

  const url = new URL(`/certificates/${certificate.code}`, getSiteUrl()).toString();
  const issued = issuedFormat.format(new Date(certificate.issued_at));

  return (
    <div className="mx-auto max-w-5xl space-y-6 print:max-w-none print:space-y-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200"
        >
          <Icon name="check" className="h-4 w-4" />
          Verified certificate, issued by USTED LearnAI
        </p>
        <CertificateActions url={url} />
      </div>

      <article
        aria-label={`Certificate of completion for ${certificate.student_name}`}
        className="certificate relative aspect-[1.414/1] w-full overflow-hidden rounded-2xl bg-white shadow-xl print:rounded-none print:shadow-none"
      >
        <div className="absolute inset-3 rounded-xl border-[3px] border-usted-burgundy sm:inset-5" />
        <div className="absolute inset-5 rounded-lg border border-usted-gold sm:inset-8" />

        <div className="relative flex h-full flex-col items-center justify-between px-[8%] py-[6%] text-center">
          <Image
            src="/usted-learnai-logo.svg"
            alt="USTED LearnAI"
            width={520}
            height={128}
            className="h-[9%] w-auto"
            priority
          />

          <div className="space-y-[1.2em] text-[clamp(0.55rem,1.6vw,1rem)] print:text-[1rem]">
            <p className="text-[1.1em] font-bold uppercase tracking-[0.35em] text-usted-burgundy">
              Certificate of completion
            </p>
            <p className="text-[1em] text-stone-600">This certifies that</p>
            <p className="font-serif text-[3em] leading-tight font-bold text-usted-charcoal">
              {certificate.student_name}
            </p>
            <div className="mx-auto h-[2px] w-1/2 bg-usted-gold" />
            <p className="text-[1em] text-stone-600">has successfully completed the course</p>
            <p className="text-[1.8em] leading-snug font-bold text-usted-burgundy-deep">
              {certificate.course_title}
            </p>
          </div>

          <div className="grid w-full grid-cols-3 items-end gap-4 text-[clamp(0.5rem,1.3vw,0.85rem)] print:text-[0.85rem]">
            <div className="text-left">
              <p className="font-semibold text-usted-charcoal">{issued}</p>
              <p className="border-t border-stone-300 pt-1 text-stone-500">Date issued</p>
            </div>
            <div className="flex justify-center">
              <span className="grid aspect-square w-[38%] min-w-10 place-items-center rounded-full bg-usted-burgundy text-usted-gold shadow-inner">
                <Icon name="award" className="h-1/2 w-1/2" />
              </span>
            </div>
            <div className="text-right">
              <p className="font-semibold text-usted-charcoal">
                {certificate.lecturer_name ?? "USTED LearnAI"}
              </p>
              <p className="border-t border-stone-300 pt-1 text-stone-500">Course lecturer</p>
            </div>
          </div>

          <p className="text-[clamp(0.45rem,1.1vw,0.75rem)] text-stone-500 print:text-[0.7rem]">
            Certificate ID <span className="font-mono font-semibold text-stone-700">{certificate.code}</span>
            {" · "}Check it at {url.replace(/^https?:\/\//, "")}
          </p>
        </div>
      </article>

      <p className="text-center text-sm text-stone-600 print:hidden">
        To save a PDF, choose <strong>Download PDF</strong>, then &ldquo;Save as PDF&rdquo; as
        the printer.{" "}
        <Link href="/verify" className="font-semibold text-usted-burgundy underline underline-offset-4">
          Check another certificate
        </Link>
      </p>
    </div>
  );
}

export default function CertificatePage({ params }: PageProps) {
  return (
    <main className="min-h-screen bg-usted-cream px-4 py-8 sm:py-12 print:bg-white print:p-0">
      {/* One landscape A4 page when printed. */}
      <style>{`@page { size: A4 landscape; margin: 0; } @media print { .certificate { height: 100vh; aspect-ratio: auto; } }`}</style>
      <Suspense
        fallback={
          <p className="mx-auto max-w-5xl rounded-2xl bg-white p-6 text-stone-600" role="status">
            Checking certificate…
          </p>
        }
      >
        <CertificateContent params={params} />
      </Suspense>
    </main>
  );
}
