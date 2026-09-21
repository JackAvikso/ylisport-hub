"use client";

import { useActionState } from "react";
import { deleteParticipantAction } from "../actions";

export function DeleteParticipantForm({
  eventId,
  participantId,
  confirmationText,
  disabled,
}: {
  eventId: string;
  participantId: string;
  confirmationText: string;
  disabled: boolean;
}) {
  const [state, action, pending] = useActionState(deleteParticipantAction, {});
  return (
    <form action={action} className="delete-participant-form">
      <input name="eventId" type="hidden" value={eventId} />
      <input name="participantId" type="hidden" value={participantId} />
      <input
        name="expectedConfirmation"
        type="hidden"
        value={confirmationText}
      />
      <label>
        Kinnitamiseks kirjuta „{confirmationText}“
        <input name="confirmation" disabled={disabled} required />
      </label>
      <button
        className="danger-button"
        disabled={disabled || pending}
        type="submit"
      >
        {pending ? "Kustutan…" : "Kustuta osaleja ja seotud tulemused"}
      </button>
      {state.error ? (
        <p className="form-error span-all" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
