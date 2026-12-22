"use client";

import { useState } from "react";
import { Icon } from "./icons";

export default function CopyButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      title={copied ? "Copied" : `Copy ${label}`}
      className="inline-grid h-7 w-7 place-items-center rounded-md text-stone-400 motion-safe:transition-colors hover:bg-stone-100 hover:text-usted-burgundy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-usted-burgundy"
    >
      <Icon name={copied ? "check" : "copy"} className="h-3.5 w-3.5" />
    </button>
  );
}
