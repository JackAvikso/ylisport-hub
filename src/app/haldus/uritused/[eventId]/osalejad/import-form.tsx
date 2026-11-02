"use client";

import { useActionState } from "react";
import { importParticipantsAction } from "./actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { FilePicker } from "@/components/file-picker";
import { AppSelect } from "@/components/app-select";

export function ParticipantImportForm({
  eventId,
  schools,
  selectedSchoolId,
}: {
  eventId: string;
  schools: Array<{ id: string; name: string }>;
  selectedSchoolId?: string;
}) {
  const [state, action, pending] = useActionState(importParticipantsAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form action={action} onSubmit={onSubmit} className="upload-form">
      <input name="eventId" type="hidden" value={eventId} />
      <label>
        Kõrgkool
        <AppSelect
          name="institutionId"
          required
          defaultValue={
            schools.some((school) => school.id === selectedSchoolId)
              ? selectedSchoolId
              : ""
          }
        >
          <option value="">Vali kõrgkool</option>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name}
            </option>
          ))}
        </AppSelect>
      </label>
      <div className="app-file-field">
        <span className="app-file-field-label">
          Valitud kõrgkooli osalejate Excel (.xlsx)
        </span>
        <FilePicker
          name="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
          ariaLabel="Osalejate Exceli fail"
        />
      </div>
      <button
        className="primary-button"
        disabled={pending || schools.length === 0}
        type="submit"
      >
        {pending ? "Impordin…" : "Impordi osalejad"}
      </button>
      <a
        className="secondary-button"
        href={`/api/events/${eventId}/participants/template`}
      >
        Laadi näidisfail
      </a>
      {state.error ? (
        <p className="form-error span-all" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.summary ? (
        <div
          className={
            state.summary.invalid
              ? "import-summary has-errors span-all"
              : "import-summary span-all"
          }
          role="status"
        >
          <strong>Imporditi {state.summary.imported} rida</strong>
          <span>
            Korras: {state.summary.valid} · parandamist vajab:{" "}
            {state.summary.invalid}
          </span>
          {state.summary.issues.length ? (
            <ul>
              {state.summary.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
