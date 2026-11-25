"use client";

import { useRef } from "react";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { deleteRegistrationAction } from "../actions";

export function DeleteRegistrationForm({
  eventId,
  sportId,
  entryId,
  label,
  expectedUpdatedAt,
  resultEditor = false,
  team = false,
  neutral = false,
}: {
  eventId: string;
  sportId: string;
  entryId: string;
  label: string;
  expectedUpdatedAt?: string;
  resultEditor?: boolean;
  team?: boolean;
  neutral?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      <form action={deleteRegistrationAction} ref={formRef}>
        <input name="eventId" type="hidden" value={eventId} />
        <input name="sportId" type="hidden" value={sportId} />
        <input name="entryId" type="hidden" value={entryId} />
        <input name="resultEditor" type="hidden" value={String(resultEditor)} />
        {expectedUpdatedAt ? (
          <input
            name="expectedUpdatedAt"
            type="hidden"
            value={expectedUpdatedAt}
          />
        ) : null}
        <button
          className={team || neutral ? "secondary-button" : "danger-button"}
          onClick={() => dialogRef.current?.showModal()}
          type="button"
        >
          {team ? "Kustuta võistkond" : "Kustuta"}
        </button>
      </form>
      <ConfirmationDialog
        confirmLabel={team ? "Kustuta võistkond" : "Kustuta registreering"}
        description={
          team
            ? "Võistkond eemaldatakse koos eelvooru ja finaali tulemuste ning liikmeseostega ka esindaja eelregistreerimise vaatest. Osalejad jäävad ürituse nimekirja alles."
            : "Sellega kustutatakse ka selle registreeringu tulemus."
        }
        destructive
        dialogRef={dialogRef}
        onConfirm={() => formRef.current?.requestSubmit()}
        title={`Kas kustutada ${team ? "võistkond" : "registreering"} „${label}“?`}
      />
    </>
  );
}
