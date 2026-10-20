"use client";

import { useActionState, useState } from "react";
import { importResultsAction, pasteEntriesAction } from "../actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { FilePicker } from "@/components/file-picker";

export function ResultImportPanel({
  eventId,
  sportId,
  form,
}: {
  eventId: string;
  sportId: string;
  form: "individual" | "team";
}) {
  const [open, setOpen] = useState<"excel" | "paste" | null>(null);
  const [importState, importAction, importPending] = useActionState(
    importResultsAction,
    {},
  );
  const [pasteState, pasteAction, pastePending] = useActionState(
    pasteEntriesAction,
    {},
  );
  const onImportSubmit = usePersistentFormSubmit(importAction);
  const onPasteSubmit = usePersistentFormSubmit(pasteAction);
  return (
    <div className="result-import-panel">
      <div className="result-import-buttons">
        <button
          className="secondary-button"
          type="button"
          onClick={() => setOpen(open === "excel" ? null : "excel")}
        >
          Impordi Excel
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => setOpen(open === "paste" ? null : "paste")}
        >
          {form === "team" ? "Kleebi tabel" : "Kleebi ID-d"}
        </button>
        <a
          className="secondary-button"
          href={`/api/events/${eventId}/sports/${sportId}/template`}
        >
          Laadi näidisfail
        </a>
      </div>
      {open === "excel" ? (
        <form
          action={importAction}
          onSubmit={onImportSubmit}
          className="inline-import-form"
        >
          <input name="eventId" type="hidden" value={eventId} />
          <input name="sportId" type="hidden" value={sportId} />
          <FilePicker
            name="file"
            accept=".xlsx"
            required
            ariaLabel="Tulemuste Exceli fail"
          />
          <button
            className="primary-button"
            disabled={importPending}
            type="submit"
          >
            {importPending ? "Impordin…" : "Impordi"}
          </button>
          {importState.error ? (
            <p className="form-error">{importState.error}</p>
          ) : null}
          {importState.success ? (
            <p className="form-success">{importState.success}</p>
          ) : null}
        </form>
      ) : null}
      {open === "paste" ? (
        <form
          action={pasteAction}
          onSubmit={onPasteSubmit}
          className="paste-form"
        >
          <input name="eventId" type="hidden" value={eventId} />
          <input name="sportId" type="hidden" value={sportId} />
          <label>
            {form === "team"
              ? "Üks võistkond real: nimi, TAB, liikme ID-d"
              : "Üks ID real"}
            <textarea
              name="pasted"
              rows={7}
              required
              placeholder={
                form === "team"
                  ? "TalTech Sinine\t1001\t1002\t1003"
                  : "1001\n1002\n1003"
              }
            />
          </label>
          <button
            className="primary-button"
            disabled={pastePending}
            type="submit"
          >
            {pastePending ? "Lisan…" : "Lisa read"}
          </button>
          {pasteState.error ? (
            <p className="form-error">{pasteState.error}</p>
          ) : null}
          {pasteState.success ? (
            <p className="form-success">{pasteState.success}</p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
