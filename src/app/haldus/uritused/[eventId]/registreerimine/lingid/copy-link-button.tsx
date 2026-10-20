"use client";

import { useState } from "react";

export function CopyLinkButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="secondary-button"
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(
          new URL(path, window.location.origin).href,
        );
        setCopied(true);
      }}
    >
      {copied ? "Kopeeritud" : "Kopeeri link"}
    </button>
  );
}
