import Link from "next/link";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles } from "@/src/components/ui/ui";

export default function CertificateNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-700">
        <Icon name="alert" className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-xl font-bold text-usted-charcoal">No certificate with this ID</h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">
        Check the ID was typed exactly as printed, for example USTED-1A2B3-C4D5E. If it
        still isn&apos;t found, the certificate wasn&apos;t issued by USTED LearnAI.
      </p>
      <Link href="/verify" className={`${buttonStyles.primary} mt-6`}>
        Try another ID
      </Link>
    </div>
  );
}
