"use client";

import { useState } from "react";

export function CopyPublicLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="secondary-button"
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(
            new URL(path, window.location.origin).toString(),
          );
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "Link kopeeritud" : "Kopeeri link"}
    </button>
  );
}
