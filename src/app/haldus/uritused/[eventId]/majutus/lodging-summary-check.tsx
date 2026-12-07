"use client";

import { useEffect, useRef } from "react";

export function LodgingSummaryCheck({
  label,
  storageKey,
}: {
  label: string;
  storageKey: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    try {
      input.checked = localStorage.getItem(storageKey) === "1";
    } catch {
      input.checked = false;
    }
  }, [storageKey]);

  return (
    <input
      ref={inputRef}
      type="checkbox"
      aria-label={label + ": korras"}
      onChange={(event) => {
        try {
          if (event.currentTarget.checked)
            localStorage.setItem(storageKey, "1");
          else localStorage.removeItem(storageKey);
        } catch {
          // The checkbox still works for the current page if storage is unavailable.
        }
      }}
    />
  );
}
