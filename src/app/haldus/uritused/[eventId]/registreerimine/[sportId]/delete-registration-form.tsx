"use client";

import { useRef } from "react";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { deleteRegistrationAction } from "../actions";

export function DeleteRegistrationForm({
  eventId,
  sportId,
  entryId,
  label,
}: {
  eventId: string;
  sportId: string;
  entryId: string;
  label: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <form action={deleteRegistrationAction} ref={formRef}>
        <input name="eventId" type="hidden" value={eventId} />
        <input name="sportId" type="hidden" value={sportId} />
        <input name="entryId" type="hidden" value={entryId} />
        <button
          className="danger-button"
          onClick={() => dialogRef.current?.showModal()}
          type="button"
        >
          Kustuta
        </button>
      </form>
      <ConfirmationDialog
        confirmLabel="Kustuta registreering"
        description="Sellega kustutatakse ka selle registreeringu tulemus."
        destructive
        dialogRef={dialogRef}
        onConfirm={() => formRef.current?.requestSubmit()}
        title={`Kas kustutada registreering „${label}“?`}
      />
    </>
  );
}
