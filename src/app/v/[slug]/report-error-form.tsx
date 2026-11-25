"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import {
  reportResultErrorAction,
  type ReportErrorState,
} from "./report-error-action";
import { GENERAL_REPORT_VALUE } from "@/issues/report-topic";
import styles from "./report-error-form.module.css";

const initialState: ReportErrorState = {};

export function ReportErrorForm({
  slug,
  sports,
  selectedSportId,
  eventId,
  triggerClassName = "danger-button",
  representativeMode = false,
}: {
  slug: string;
  sports: Array<{ id: string; name: string }>;
  selectedSportId?: string;
  eventId?: string;
  triggerClassName?: string;
  representativeMode?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const successDialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const sportPickerRef = useRef<HTMLDivElement>(null);
  const sportTriggerRef = useRef<HTMLButtonElement>(null);
  const sportPickerId = useId();
  const [sportId, setSportId] = useState(
    selectedSportId ?? GENERAL_REPORT_VALUE,
  );
  const [sportPickerOpen, setSportPickerOpen] = useState(false);
  const [state, action, pending] = useActionState(
    reportResultErrorAction,
    initialState,
  );

  useEffect(() => {
    if (!state.confirmationId) return;
    dialogRef.current?.close();
    formRef.current?.reset();
    if (!successDialogRef.current?.open) successDialogRef.current?.showModal();
  }, [state.confirmationId]);

  useEffect(() => {
    if (!sportPickerOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!sportPickerRef.current?.contains(event.target as Node)) {
        setSportPickerOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [sportPickerOpen]);

  const selectedSport = sports.find((sport) => sport.id === sportId);

  return (
    <>
      <button
        className={triggerClassName}
        onClick={() => {
          if (state.confirmationId) {
            setSportId(selectedSportId ?? GENERAL_REPORT_VALUE);
            setSportPickerOpen(false);
          }
          dialogRef.current?.showModal();
        }}
        type="button"
      >
        Märkasid tulemustes viga?
      </button>
      <dialog
        aria-labelledby="result-error-dialog-title"
        className={styles.dialog}
        onClose={() => setSportPickerOpen(false)}
        ref={dialogRef}
      >
        <div className={styles.heading}>
          <h2 id="result-error-dialog-title">Märkasid tulemustes viga?</h2>
          <button
            aria-label="Sulge"
            className={styles.close}
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            ×
          </button>
        </div>
        <form
          action={action}
          className={styles.form}
          data-no-unsaved-warning
          ref={formRef}
        >
          <input name="slug" type="hidden" value={slug} />
          {eventId ? (
            <input name="eventId" type="hidden" value={eventId} />
          ) : null}
          <div aria-hidden="true" className={styles.honeypot}>
            <label>
              Veebileht
              <input autoComplete="off" name="contactWebsite" tabIndex={-1} />
            </label>
          </div>
          <div className={styles.sportField}>
            <span id={`${sportPickerId}-label`}>Teema</span>
            <input name="sportId" type="hidden" value={sportId} />
            <div
              className={styles.sportPicker}
              onKeyDown={(event) => {
                if (event.key === "Escape" && sportPickerOpen) {
                  event.preventDefault();
                  event.stopPropagation();
                  setSportPickerOpen(false);
                  sportTriggerRef.current?.focus();
                }
              }}
              ref={sportPickerRef}
            >
              <button
                aria-controls={`${sportPickerId}-options`}
                aria-expanded={sportPickerOpen}
                aria-haspopup="true"
                aria-labelledby={`${sportPickerId}-label ${sportPickerId}-value`}
                className={styles.sportTrigger}
                onClick={() => setSportPickerOpen((open) => !open)}
                ref={sportTriggerRef}
                type="button"
              >
                <span id={`${sportPickerId}-value`}>
                  {sportId === GENERAL_REPORT_VALUE
                    ? "Üldine"
                    : (selectedSport?.name ?? "Vali teema")}
                </span>
                <span aria-hidden="true">⌄</span>
              </button>
              <div
                className={styles.sportOptions}
                hidden={!sportPickerOpen}
                id={`${sportPickerId}-options`}
              >
                <button
                  aria-current={
                    sportId === GENERAL_REPORT_VALUE ? "true" : undefined
                  }
                  onClick={() => {
                    setSportId(GENERAL_REPORT_VALUE);
                    setSportPickerOpen(false);
                    sportTriggerRef.current?.focus();
                  }}
                  type="button"
                >
                  Üldine
                </button>
                {sports.map((sport) => (
                  <button
                    aria-current={sport.id === sportId ? "true" : undefined}
                    key={sport.id}
                    onClick={() => {
                      setSportId(sport.id);
                      setSportPickerOpen(false);
                      sportTriggerRef.current?.focus();
                    }}
                    type="button"
                  >
                    {sport.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <label>
            {representativeMode ? "Kirjelda muret" : "Mis probleem?"}
            <textarea maxLength={2000} name="problem" required rows={4} />
            <small>
              Kirjelda lühidalt, kas sinu tulemus puudu, aeg vale vms
            </small>
          </label>
          <label>
            Sinu ID
            <input maxLength={80} name="participantExternalId" required />
          </label>
          <div aria-live="polite">
            {state.error ? <p className="form-error">{state.error}</p> : null}
          </div>
          <button
            className={styles.submit}
            disabled={pending || !sportId}
            type="submit"
          >
            {pending ? "Saadan…" : representativeMode ? "Saada" : "Saada teade"}
          </button>
        </form>
      </dialog>
      <dialog
        aria-labelledby="result-error-success-title"
        className={`${styles.dialog} ${styles.successDialog}`}
        ref={successDialogRef}
      >
        <h2 id="result-error-success-title">Teade saadetud</h2>
        <p>{state.success}</p>
        <button
          className={styles.successClose}
          onClick={() => successDialogRef.current?.close()}
          type="button"
        >
          Sulge
        </button>
      </dialog>
    </>
  );
}
