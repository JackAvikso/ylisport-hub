"use client";

export function StandingPreviewControls() {
  const commands = [
    ["reorder", "Vaheta esikohti"],
    ["multiple", "Näita suuremat kohavahetust"],
    ["scores", "Muuda ainult punkte"],
    ["publication", "Proovi uut avaldamist"],
    ["leader-rise", "Osaleja tõuseb TOP 3-s"],
    ["medal-rise", "Proovi medaliarvestuse TOP 3"],
    ["leader-entry", "Uus osaleja TOP 3-s"],
    ["popularity", "Populaarsuse kohavahetus"],
    ["metrics", "Proovi ülemisi kaarte"],
    ["hundred", "Tulemused 100%"],
    ["unchanged", "Värskenda samade andmetega"],
  ] as const;

  return (
    <aside className="standing-preview-controls" aria-label="Pingerea proov">
      <strong>Pingerea proov</strong>
      {commands.map(([command, label]) => (
        <button
          key={command}
          type="button"
          className="secondary-button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("standing-preview", { detail: command }),
            )
          }
        >
          {label}
        </button>
      ))}
    </aside>
  );
}
