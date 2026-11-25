"use client";

import { createPortal } from "react-dom";
import { useActionState, useId, useRef } from "react";
import { deleteSportAction } from "../../spordialad/actions";
import { clearSportResultsAction } from "../actions";

export function ClearResultsForm({
  eventId,
  sportId,
  sportName,
  canDeleteSport,
}: {
  eventId: string;
  sportId: string;
  sportName: string;
  canDeleteSport: boolean;
}) {
  const [state, action, pending] = useActionState(clearSportResultsAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const modeRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  function confirm(mode: "all" | "results") {
    if (!modeRef.current) return;
    modeRef.current.value = mode;
    dialogRef.current?.close();
    formRef.current?.requestSubmit();
  }
  return (
    <>
      <form action={action} ref={formRef} className="clear-results-form">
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
        {state.error &&
          createPortal(
            <p className="form-error result-toolbar-feedback" role="alert">
              {state.error}
            </p>,
            document.body,
          )}
        {state.success &&
          createPortal(
            <p className="form-success result-toolbar-feedback" role="status">
              {state.success}
            </p>,
            document.body,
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
            {canDeleteSport ? (
              <button
                type="button"
                className="danger-button"
                disabled={pending}
                onClick={() => {
                  dialogRef.current?.close();
                  deleteDialogRef.current?.showModal();
                }}
              >
                Kustuta kogu spordiala
              </button>
            ) : null}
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
      {canDeleteSport ? (
        <dialog
          ref={deleteDialogRef}
          className="event-delete-dialog app-confirm-dialog"
          aria-labelledby={id + "-delete-title"}
        >
          <form action={deleteSportAction} data-no-unsaved-warning>
            <input name="eventId" type="hidden" value={eventId} />
            <input name="sportId" type="hidden" value={sportId} />
            <h2 id={id + "-delete-title"}>
              Kustuta kogu spordiala „{sportName}”
            </h2>
            <p>
              See eemaldab spordiala koos kõigi selle registreeringute,
              võistkondade, eelvooru ja finaali tulemuste ning avaldatud
              tulemustega. Ürituse osalejate alusnimekiri ja teised spordialad
              säilivad. Kustutamist ei saa tagasi võtta.
            </p>
            <label>
              Kinnituseks sisesta täpselt „{sportName}”
              <input name="confirmation" required autoComplete="off" />
            </label>
            <div className="event-delete-dialog-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => deleteDialogRef.current?.close()}
              >
                Loobu
              </button>
              <button type="submit" className="danger-button">
                Kustuta kogu spordiala
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
    </>
  );
}
