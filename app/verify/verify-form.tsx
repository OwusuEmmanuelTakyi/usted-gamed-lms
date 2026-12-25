"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, inputStyles } from "@/src/components/ui/ui";

const CODE = /^USTED-[0-9A-F]{5}-[0-9A-F]{5}$/;

function normalise(value: string): string {
  const compact = value.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^USTED/, "");
  if (compact.length !== 10) {
    return value.trim().toUpperCase();
  }
  return `USTED-${compact.slice(0, 5)}-${compact.slice(5)}`;
}

export default function VerifyForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const code = normalise(value);
        if (!CODE.test(code)) {
          setError("Certificate IDs look like USTED-1A2B3-C4D5E. Check it and try again.");
          return;
        }
        setError(null);
        setPending(true);
        router.push(`/certificates/${code}`);
      }}
      className="space-y-3"
      noValidate
    >
      <label htmlFor="certificate-code" className="block text-sm font-semibold text-usted-charcoal">
        Certificate ID
      </label>
      <input
        id="certificate-code"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="USTED-1A2B3-C4D5E"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "certificate-code-error" : undefined}
        className={`${inputStyles} font-mono uppercase`}
      />
      {error && (
        <p id="certificate-code-error" role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${buttonStyles.primary} w-full`}>
        <Icon name="search" className="h-4 w-4" />
        {pending ? "Checking…" : "Check certificate"}
      </button>
    </form>
  );
}
