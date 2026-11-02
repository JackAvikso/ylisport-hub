"use client";

import { useActionState, useId, useRef } from "react";
import { clearSportResultsAction } from "../actions";

export function ClearResultsForm({
  eventId,
  sportId,
}: {
  eventId: string;
  sportId: string;
}) {
  const [state, action, pending] = useActionState(clearSportResultsAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const modeRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  function confirm(mode: "all" | "results") {
    if (!modeRef.current) return;
    modeRef.current.value = mode;
    dialogRef.current?.close();
    formRef.current?.requestSubmit();
  }
  return (
    <>
      <form action={action} ref={formRef}>
        <input name="eventId" type="hidden" value={eventId} />
        <input name="sportId" type="hidden" value={sportId} />
        <input
          name="deleteMode"
          type="hidden"
          ref={modeRef}
          defaultValue="results"
        />
        <button
          className="danger-button"
          disabled={pending}
          onClick={() => dialogRef.current?.showModal()}
          type="button"
        >
          {pending ? "Kustutan…" : "Kustuta"}
        </button>
        {state.error && (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="form-success" role="status">
            {state.success}
          </p>
        )}
      </form>
      <dialog
        ref={dialogRef}
        className="event-delete-dialog app-confirm-dialog"
        aria-labelledby={id + "-title"}
        aria-describedby={id + "-description"}
      >
        <div className="app-confirm-dialog-content">
          <h2 id={id + "-title"}>Mida soovid kustutada?</h2>
          <p id={id + "-description"}>
            Kas kustutada kõik selle spordiala sisestatud tulemused ja ID-d või
            ainult tulemused? Mõlemad valikud kustutavad ka eelvooru ja finaali
            tulemused. Ürituse osalejate alusnimekiri ja teiste spordialade
            andmed jäävad alles. Kustutamist ei saa tagasi võtta.
          </p>
          <div className="clear-results-choices">
            <button
              type="button"
              className="danger-button"
              disabled={pending}
              onClick={() => confirm("all")}
            >
              Kustuta kõik sisestatud tulemused ja ID-d
            </button>
            <button
              type="button"
              className="danger-button"
              disabled={pending}
              onClick={() => confirm("results")}
            >
              Kustuta ainult sisestatud tulemused
            </button>
          </div>
          <p className="muted">
            Ainult tulemuste kustutamisel jäävad selle spordiala ID-d ja
            võistkonnad alles.
          </p>
          <div className="event-delete-dialog-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={pending}
              onClick={() => dialogRef.current?.close()}
            >
              Loobu
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
