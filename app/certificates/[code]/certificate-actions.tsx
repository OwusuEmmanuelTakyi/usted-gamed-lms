"use client";

import { useState } from "react";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles } from "@/src/components/ui/ui";

// Print (or "Save as PDF") and copy-link buttons. Hidden when printing.
export default function CertificateActions({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button type="button" onClick={() => window.print()} className={buttonStyles.primary}>
        <Icon name="printer" className="h-4 w-4" />
        Download PDF
      </button>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          } catch {
            window.prompt("Copy this link:", url);
          }
        }}
        className={buttonStyles.secondary}
      >
        <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
        {copied ? "Link copied" : "Copy share link"}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
