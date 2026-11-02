"use client";

import { useRef, useState } from "react";

export function OrganizerLinksPrintDialog({
  eventId,
  items,
}: {
  eventId: string;
  items: Array<{ id: string; name: string }>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(
    () => new Set(items.map((item) => item.id)),
  );
  const [format, setFormat] = useState<"pdf" | "xlsx" | "docx">("pdf");
  return (
    <>
      <button
        type="button"
        className="secondary-button"
        disabled={!items.length}
        onClick={() => dialog.current?.showModal()}
      >
        Prindi
      </button>
      <dialog
        className="award-print-dialog"
        ref={dialog}
        aria-labelledby="organizer-print-title"
      >
        <div className="award-print-heading">
          <div>
            <span className="eyebrow">EELREGISTREERINGUD</span>
            <h2 id="organizer-print-title">Prindi või ekspordi</h2>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => dialog.current?.close()}
          >
            Sulge
          </button>
        </div>
        <div className="award-print-list-heading">
          <strong>
            Vali spordialad, mille eelregistreeringud alla laadida
          </strong>
          <div>
            <button
              type="button"
              className="text-button"
              onClick={() => setSelected(new Set(items.map((item) => item.id)))}
            >
              Vali kõik
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => setSelected(new Set())}
            >
              Tühjenda
            </button>
          </div>
        </div>
        <div className="award-print-items">
          {items.map((item) => (
            <label className="award-print-item" key={item.id}>
              <input
                type="checkbox"
                checked={selected.has(item.id)}
                onChange={() =>
                  setSelected((current) => {
                    const next = new Set(current);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }
              />
              <span className="award-print-item-name">{item.name}</span>
            </label>
          ))}
        </div>
        <fieldset className="award-print-formats">
          <legend>Vorming</legend>
          {(["pdf", "xlsx", "docx"] as const).map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="organizer-export-format"
                checked={format === value}
                onChange={() => setFormat(value)}
              />
              {value === "pdf" ? "PDF" : value === "xlsx" ? "Excel" : "Word"}
            </label>
          ))}
        </fieldset>
        <div className="award-print-actions">
          <span>{selected.size} valitud</span>
          <button
            type="button"
            className="primary-button"
            disabled={!selected.size}
            onClick={() => {
              const url = new URL(
                `/api/events/${eventId}/organizer-links/${format}`,
                window.location.origin,
              );
              url.searchParams.set("items", [...selected].join(","));
              window.location.assign(url.toString());
            }}
          >
            Laadi fail alla
          </button>
        </div>
      </dialog>
    </>
  );
}
