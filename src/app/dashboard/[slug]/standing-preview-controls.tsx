"use client";

export function StandingPreviewControls() {
  return (
    <aside className="standing-preview-controls" aria-label="Dashboardi proov">
      <button
        type="button"
        className="secondary-button"
        onClick={() => window.dispatchEvent(new Event("dashboard-preview-all"))}
      >
        Proovi kogu avaldamise animatsiooni
      </button>
    </aside>
  );
}
