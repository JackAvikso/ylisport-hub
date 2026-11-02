"use client";

import { useRef } from "react";
import { updateResultErrorReportAction } from "./actions";

export function ReportedErrorNoteForm({
  eventId,
  reportId,
  internalNote,
  resolved,
}: {
  eventId: string;
  reportId: string;
  internalNote: string | null;
  resolved: boolean;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  async function update(formData: FormData) {
    await updateResultErrorReportAction(formData);
    if (formData.get("intent") === "save")
      detailsRef.current?.removeAttribute("open");
  }

  return (
    <form action={update} className="result-error-note-form">
      <input name="eventId" type="hidden" value={eventId} />
      <input name="reportId" type="hidden" value={reportId} />
      <details className="result-error-note-details" ref={detailsRef}>
        <summary className="result-error-card-action">
          {internalNote ? "Muuda lisainfot" : "Lisainfo endale"}
        </summary>
        <textarea
          aria-label="Lisainfo endale"
          defaultValue={internalNote ?? ""}
          maxLength={4000}
          name="internalNote"
          rows={2}
        />
        <button
          className="secondary-button result-error-card-action"
          name="intent"
          type="submit"
          value="save"
        >
          Salvesta lisainfo
        </button>
      </details>
      {!resolved ? (
        <button
          className="primary-button result-error-resolve-button result-error-card-action"
          name="intent"
          type="submit"
          value="resolve"
        >
          Märgi lahendatuks
        </button>
      ) : null}
    </form>
  );
}
