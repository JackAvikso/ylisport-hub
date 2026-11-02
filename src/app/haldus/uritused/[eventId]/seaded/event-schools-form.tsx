"use client";

import { useActionState } from "react";
import { updateEventSchoolsAction } from "./school-actions";

export function EventSchoolsForm({
  eventId,
  schools,
  selectedIds,
}: {
  eventId: string;
  schools: Array<{ id: string; fullName: string; shortName: string }>;
  selectedIds: string[];
}) {
  const [state, action, pending] = useActionState(updateEventSchoolsAction, {});
  return (
    <form action={action}>
      <input name="eventId" type="hidden" value={eventId} />
      <div className="school-selection-grid">
        {schools.map((school) => (
          <label className="checkbox-label" key={school.id}>
            <input
              name="schoolIds"
              type="checkbox"
              value={school.id}
              defaultChecked={selectedIds.includes(school.id)}
            />
            <span title={school.fullName}>{school.shortName}</span>
          </label>
        ))}
      </div>
      <p>
        Seotud osalejate, tulemuste, esindajate või majutusega kõrgkooli ei saa
        ürituselt eemaldada.
      </p>
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Salvesta kõrgkoolid"}
      </button>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
