"use client";
import { useRef, useState } from "react";
export function RegistrationPrintDialog({ sportId }: { sportId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState("pdf");
  return (
    <>
      <button
        className="secondary-button"
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        Prindi
      </button>
      <dialog
        className="award-print-dialog"
        ref={dialog}
        aria-labelledby="registration-print-title"
      >
        <div className="award-print-heading">
          <h2 id="registration-print-title">Prindi või ekspordi</h2>
          <button
            className="secondary-button"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Sulge
          </button>
        </div>
        <p>Laadi alla selle spordiala registreeringute nimekiri.</p>
        <fieldset className="award-print-formats">
          <legend>Vorming</legend>
          {[
            ["pdf", "PDF"],
            ["xlsx", "Excel"],
            ["docx", "Word"],
          ].map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="registration-format"
                checked={format === value}
                onChange={() => setFormat(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="award-print-actions">
          <a
            className="primary-button"
            href={`/api/registrations/${sportId}/${format}`}
            download
          >
            Laadi fail alla
          </a>
        </div>
      </dialog>
    </>
  );
}
