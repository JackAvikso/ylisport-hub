"use client";

import { useRef } from "react";
import { ConfirmationDialog } from "@/components/confirmation-dialog";
import { closeRegistrationEditorAction } from "../actions";

export function CloseRegistrationEditorForm({
  eventId,
  sportId,
}: {
  eventId: string;
  sportId: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  function leave() {
    const dirtyForm = document.querySelector<HTMLFormElement>(
      "form.registration-form[data-dirty='true']",
    );
    if (dirtyForm) {
      dialogRef.current?.showModal();
      return;
    }
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form
        action={closeRegistrationEditorAction}
        data-no-unsaved-warning
        ref={formRef}
      >
        <input name="eventId" type="hidden" value={eventId} />
        <input name="sportId" type="hidden" value={sportId} />
        <button className="secondary-button" onClick={leave} type="button">
          Tagasi ülevaatesse
        </button>
      </form>
      <ConfirmationDialog
        confirmLabel="Lahku lehelt"
        description="Sellel lehel on salvestamata muudatusi, mis lähevad lahkudes kaotsi."
        dialogRef={dialogRef}
        onConfirm={() => {
          const dirtyForm = document.querySelector<HTMLFormElement>(
            "form.registration-form[data-dirty='true']",
          );
          if (dirtyForm) delete dirtyForm.dataset.dirty;
          formRef.current?.requestSubmit();
        }}
        title="Kas soovid lehelt lahkuda?"
      />
    </>
  );
}
