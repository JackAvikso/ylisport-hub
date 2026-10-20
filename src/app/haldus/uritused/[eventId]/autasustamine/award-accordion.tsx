"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import type { AwardPublicationState } from "@/awards/service";
import { setAwardReviewCheckAction } from "./review-actions";

function publicationLabel(state: AwardPublicationState) {
  return state === "final"
    ? "Kinnitatud"
    : state === "preliminary"
      ? "Esialgne"
      : "Tulemus puudub";
}

export function AwardAccordion({
  eventId,
  reviewKey,
  reviewed,
  title,
  state,
  note,
  children,
}: {
  eventId: string;
  reviewKey: string;
  reviewed: boolean;
  title: string;
  state: AwardPublicationState;
  note?: string;
  children: ReactNode;
}) {
  const bodyId = useId();
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(reviewed);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function updateCheck(nextChecked: boolean) {
    setChecked(nextChecked);
    setError(null);
    startTransition(async () => {
      try {
        const result = await setAwardReviewCheckAction(
          eventId,
          reviewKey,
          nextChecked,
        );
        if (result.error) {
          setChecked(!nextChecked);
          setError(result.error);
        }
      } catch {
        setChecked(!nextChecked);
        setError("Märget ei saanud salvestada. Proovi uuesti.");
      }
    });
  }

  return (
    <section
      className={`data-panel award-accordion${open ? " is-open" : ""}${checked ? " is-reviewed" : ""}`}
    >
      <div className="award-accordion-header">
        <label className="award-review-control">
          <input
            aria-label={
              checked
                ? `Eemalda ${title} kontrollimise märge`
                : `Märgi ${title} kontrollituks`
            }
            checked={checked}
            disabled={pending}
            onChange={(event) => updateCheck(event.target.checked)}
            type="checkbox"
          />
        </label>
        <button
          aria-controls={bodyId}
          aria-expanded={open}
          className="award-accordion-toggle"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          <span className="award-accordion-heading">
            <strong>{title}</strong>
            {note ? (
              <small className="award-accordion-note">{note}</small>
            ) : null}
          </span>
          <span className="award-accordion-state">
            <span className={`public-status ${state}`}>
              {publicationLabel(state)}
            </span>
            <span className="award-accordion-chevron" aria-hidden="true">
              ⌄
            </span>
          </span>
        </button>
      </div>
      {error ? (
        <p className="form-error award-review-error" role="alert">
          {error}
        </p>
      ) : null}
      {open ? (
        <div className="award-accordion-body" id={bodyId}>
          {children}
        </div>
      ) : null}
    </section>
  );
}
