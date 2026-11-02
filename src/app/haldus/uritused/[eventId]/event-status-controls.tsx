"use client";

import { useActionState } from "react";
import {
  finishEventAction,
  openEventAction,
  reopenEventAction,
} from "./actions";

export function EventStatusControls({
  eventId,
  status,
}: {
  eventId: string;
  status: "draft" | "active" | "finished";
}) {
  const [openState, openAction, openPending] = useActionState(
    openEventAction,
    {},
  );
  const [finishState, finishAction, finishPending] = useActionState(
    finishEventAction,
    {},
  );
  const [reopenState, reopenAction, reopenPending] = useActionState(
    reopenEventAction,
    {},
  );
  const state =
    status === "draft"
      ? openState
      : status === "finished"
        ? reopenState
        : finishState;
  return (
    <section
      className={
        status === "active"
          ? "danger-zone event-status-panel event-finish-zone"
          : "data-panel event-status-panel"
      }
    >
      <h2>
        {status === "draft"
          ? "Ava üritus"
          : status === "finished"
            ? "Üritus on lõpetatud"
            : "Lõpeta üritus"}
      </h2>
      <p>
        {status === "draft"
          ? "Üritus on ettevalmistamisel. Avamine teeb selle avalike tulemuste vaates nähtavaks; eelregistreerimist saab avada sellest sõltumatult."
          : status === "finished"
            ? "Kõik tulemused on tervikuna lukustatud. Vajadusel saab administraator ürituse uuesti avada."
            : "Lõpetamine on võimalik alles siis, kui kõik spordialad on lõplikult kinnitatud."}
      </p>
      <form
        action={
          status === "draft"
            ? openAction
            : status === "finished"
              ? reopenAction
              : finishAction
        }
      >
        <input name="eventId" type="hidden" value={eventId} />
        <button
          className={status === "active" ? "danger-button" : "primary-button"}
          disabled={openPending || finishPending || reopenPending}
          type="submit"
        >
          {status === "draft"
            ? "Ava üritus"
            : status === "finished"
              ? "Ava üritus uuesti"
              : "Lõpeta üritus"}
        </button>
      </form>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
    </section>
  );
}
