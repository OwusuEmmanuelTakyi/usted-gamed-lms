"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./icons";

// A search box that submits its GET form. Press "/" anywhere to jump to it.
export default function SearchField({
  id,
  label,
  placeholder,
  defaultValue,
}: {
  id: string;
  label: string;
  placeholder: string;
  defaultValue: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";
      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon
        name="search"
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
      />
      <input
        ref={inputRef}
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        aria-keyshortcuts="/"
        className="min-h-11 w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-12 text-sm text-usted-charcoal shadow-sm outline-none placeholder:text-stone-400 focus-visible:border-usted-burgundy focus-visible:ring-4 focus-visible:ring-usted-burgundy/10"
      />
      <kbd
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-xs text-stone-500 sm:block"
      >
        /
      </kbd>
    </div>
  );
}
