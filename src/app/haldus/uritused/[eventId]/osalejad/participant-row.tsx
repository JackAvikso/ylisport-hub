"use client";

import { AppSelect } from "@/components/app-select";
import { useActionState, useState } from "react";
import { updateParticipantAction } from "./actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { ParticipantDeleteDialog } from "./participant-delete-dialog";

type School = { id: string; name: string };
type Participant = {
  id: string;
  externalId: string | null;
  fullName: string | null;
  sex: "M" | "N" | null;
  institutionId: string | null;
  institutionName: string | null;
  comment: string | null;
  hasImportError: boolean;
  importErrors: string[];
};

export function ParticipantRow({
  eventId,
  participant,
  schools,
  editable,
}: {
  eventId: string;
  participant: Participant;
  schools: School[];
  editable: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(updateParticipantAction, {});
  const onSubmit = usePersistentFormSubmit(action);

  if (editing && editable) {
    return (
      <form
        action={action}
        onSubmit={onSubmit}
        className="participant-edit-row"
      >
        <input name="eventId" type="hidden" value={eventId} />
        <input name="participantId" type="hidden" value={participant.id} />
        <input
          aria-label="ID"
          name="externalId"
          defaultValue={participant.externalId ?? ""}
        />
        <input
          aria-label="Nimi"
          name="fullName"
          defaultValue={participant.fullName ?? ""}
        />
        <AppSelect
          aria-label="Sugu"
          name="sex"
          defaultValue={participant.sex ?? ""}
        >
          <option value="">—</option>
          <option value="M">M</option>
          <option value="N">N</option>
        </AppSelect>
        <AppSelect
          aria-label="Kõrgkool"
          name="institutionId"
          defaultValue={participant.institutionId ?? ""}
        >
          <option value="">—</option>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name}
            </option>
          ))}
        </AppSelect>
        <input
          aria-label="Kommentaar"
          name="comment"
          defaultValue={participant.comment ?? ""}
        />
        <div className="row-actions">
          <button className="link-button" disabled={pending} type="submit">
            Salvesta
          </button>
          <button
            className="link-button"
            type="button"
            onClick={() => setEditing(false)}
          >
            Tühista
          </button>
        </div>
        {state.error ? (
          <p className="form-error span-all">{state.error}</p>
        ) : null}
        {state.success ? (
          <p className="form-success span-all">{state.success}</p>
        ) : null}
      </form>
    );
  }

  return (
    <div
      className={
        participant.hasImportError
          ? "participant-row row-error"
          : "participant-row"
      }
    >
      <span>{participant.externalId || "—"}</span>
      <strong>{participant.fullName || "—"}</strong>
      <span>{participant.sex || "—"}</span>
      <span>{participant.institutionName || "—"}</span>
      <span>{participant.comment || ""}</span>
      <span>
        {participant.hasImportError ? (
          <span
            className="error-badge"
            title={participant.importErrors.join(", ")}
          >
            Viga: {participant.importErrors.join(", ")}
          </span>
        ) : (
          <span className="ok-badge">Korras</span>
        )}
      </span>
      <div>
        {editable ? (
          <div className="row-actions participant-row-actions">
            <ParticipantDeleteDialog
              eventId={eventId}
              participantId={participant.id}
              participantName={participant.fullName || "nimeta osaleja"}
            />
            <button
              className="link-button"
              type="button"
              onClick={() => setEditing(true)}
            >
              Muuda
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
