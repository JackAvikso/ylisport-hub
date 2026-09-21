"use client";

import { useActionState } from "react";
import { finishEventAction, reopenEventAction } from "./actions";

export function EventStatusControls({
  eventId,
  finished,
}: {
  eventId: string;
  finished: boolean;
}) {
  const [finishState, finishAction, finishPending] = useActionState(
    finishEventAction,
    {},
  );
  const [reopenState, reopenAction, reopenPending] = useActionState(
    reopenEventAction,
    {},
  );
  const state = finished ? reopenState : finishState;
  return (
    <section
      className={finished ? "data-panel" : "danger-zone event-finish-zone"}
    >
      <h2>{finished ? "Üritus on lõpetatud" : "Lõpeta üritus"}</h2>
      <p>
        {finished
          ? "Kõik tulemused on tervikuna lukustatud. Vajadusel saab administraator ürituse uuesti avada."
          : "Lõpetamine on võimalik alles siis, kui kõik spordialad on lõplikult kinnitatud."}
      </p>
      <form action={finished ? reopenAction : finishAction}>
        <input name="eventId" type="hidden" value={eventId} />
        <button
          className={finished ? "secondary-button" : "danger-button"}
          disabled={finishPending || reopenPending}
          type="submit"
        >
          {finished ? "Ava üritus uuesti" : "Lõpeta üritus"}
        </button>
      </form>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
    </section>
  );
}
