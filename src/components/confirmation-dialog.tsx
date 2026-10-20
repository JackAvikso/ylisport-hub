"use client";

import { useId, type RefObject } from "react";

export function ConfirmationDialog({
  dialogRef,
  title,
  description,
  confirmLabel,
  onConfirm,
  pending = false,
  destructive = false,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  destructive?: boolean;
}) {
  const id = useId();
  return (
    <dialog
      aria-describedby={`${id}-description`}
      aria-labelledby={`${id}-title`}
      className="event-delete-dialog app-confirm-dialog"
      ref={dialogRef}
    >
      <div className="app-confirm-dialog-content">
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-description`}>{description}</p>
        <div className="event-delete-dialog-actions">
          <button
            className="secondary-button"
            disabled={pending}
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Loobu
          </button>
          <button
            className={destructive ? "danger-button" : "primary-button"}
            disabled={pending}
            onClick={() => {
              dialogRef.current?.close();
              onConfirm();
            }}
            type="button"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
