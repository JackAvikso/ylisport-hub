"use client";

import { useState } from "react";

export function StandingPreviewControls() {
  const [streaming, setStreaming] = useState(false);

  return (
    <aside className="standing-preview-controls" aria-label="Dashboardi proov">
      <button
        type="button"
        className="secondary-button"
        onClick={() => window.dispatchEvent(new Event("dashboard-preview-all"))}
      >
        Proovi kogu avaldamise animatsiooni
      </button>
      <button
        type="button"
        className="secondary-button"
        aria-pressed={streaming}
        onClick={() => {
          const running = !streaming;
          setStreaming(running);
          window.dispatchEvent(
            new CustomEvent("dashboard-preview-stream", {
              detail: { running },
            }),
          );
        }}
      >
        {streaming
          ? "Peata järjestikuste tulemuste proov"
          : "Proovi järjestikuseid esialgseid tulemusi"}
      </button>
      <span role="status">
        Proov lisab samale alale tulemusi juhusliku 1,8–5,5 sekundi vahega ega
        kirjuta andmebaasi.
      </span>
    </aside>
  );
}
