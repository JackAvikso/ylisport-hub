"use client";

import { useId, useRef, useState } from "react";
import { printFormats, type PrintFormat } from "@/reports/print-options";

export function SportPrintDialog({
  slug,
  sportId,
}: {
  slug: string;
  sportId: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [format, setFormat] = useState<PrintFormat>("pdf");
  const path = `/api/public/${encodeURIComponent(slug)}/sports/${encodeURIComponent(sportId)}`;

  return (
    <>
      <button
        className="primary-button"
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        Prindi
      </button>
      <dialog
        className="award-print-dialog"
        ref={dialog}
        aria-labelledby={titleId}
      >
        <div className="award-print-heading">
          <h2 id={titleId}>Prindi tulemused</h2>
          <button
            className="secondary-button"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Sulge
          </button>
        </div>
        <fieldset className="award-print-formats">
          <legend>Vorming</legend>
          {(["pdf", "xlsx", "docx"] as const).map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="sport-print-format"
                checked={format === value}
                onChange={() => setFormat(value)}
              />
              {printFormats[value]}
            </label>
          ))}
        </fieldset>
        <div className="award-print-actions">
          <a className="primary-button" href={`${path}/${format}`} download>
            Laadi fail alla
          </a>
        </div>
      </dialog>
    </>
  );
}
