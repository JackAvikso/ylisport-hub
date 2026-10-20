"use client";

import { useActionState } from "react";
import { deleteParticipantAction } from "../actions";

export function DeleteParticipantForm({
  eventId,
  participantId,
  confirmationText,
  disabled,
  onCancel,
}: {
  eventId: string;
  participantId: string;
  confirmationText: string;
  disabled: boolean;
  onCancel?: () => void;
}) {
  const [state, action, pending] = useActionState(deleteParticipantAction, {});
  return (
    <form
      action={action}
      className="delete-participant-form"
      data-no-unsaved-warning
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="participantId" type="hidden" value={participantId} />
      <label>
        Kinnitamiseks kirjuta „{confirmationText}“
        <input
          name="confirmation"
          autoComplete="off"
          disabled={disabled}
          required
        />
      </label>
      <div className="delete-participant-actions">
        {onCancel ? (
          <button
            className="secondary-button"
            disabled={pending}
            onClick={onCancel}
            type="button"
          >
            Tagasi
          </button>
        ) : null}
        <button
          className="danger-button"
          disabled={disabled || pending}
          type="submit"
        >
          {pending ? "Kustutan…" : "Kustuta osaleja ja seotud tulemused"}
        </button>
      </div>
      {state.error ? (
        <p className="form-error span-all" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
