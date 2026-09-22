"use client";

import { useActionState } from "react";
import { ParticipantPicker } from "./[sportId]/participant-picker";
import { saveMvpSelectionAction, type MvpSelectionState } from "./mvp-actions";

type ParticipantOption = {
  id: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
  institutionId: string;
  institutionName: string;
};

export function MvpSelectionForm({
  eventId,
  institutionId,
  initial,
}: {
  eventId: string;
  institutionId: string;
  initial?: ParticipantOption;
}) {
  const [state, action, pending] = useActionState<MvpSelectionState, FormData>(
    saveMvpSelectionAction,
    {},
  );
  return (
    <form action={action} className="mvp-selection-form">
      <input name="eventId" type="hidden" value={eventId} />
      <ParticipantPicker
        eventId={eventId}
        institutionId={institutionId}
        multiple={false}
        maximum={1}
        initial={initial ? [initial] : []}
      />
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Salvesta valik"}
      </button>
    </form>
  );
}
