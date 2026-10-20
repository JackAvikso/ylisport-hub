"use client";

import { useActionState, useRef } from "react";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <form action={action} ref={formRef}>
        <input name="eventId" type="hidden" value={eventId} />
        <input name="sportId" type="hidden" value={sportId} />
        <button
          className="danger-button"
          disabled={pending}
          onClick={() => dialogRef.current?.showModal()}
          type="button"
        >
          Kustuta tulemused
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
      <ConfirmationDialog
        confirmLabel={pending ? "Kustutan…" : "Kustuta tulemused"}
        description="Registreeritud osalejad ja võistkonnad jäävad alles. Kustutatud tulemusi ei saa taastada."
        destructive
        dialogRef={dialogRef}
        onConfirm={() => formRef.current?.requestSubmit()}
        pending={pending}
        title="Kas kustutada kõik selle spordiala tulemused?"
      />
    </>
  );
}
