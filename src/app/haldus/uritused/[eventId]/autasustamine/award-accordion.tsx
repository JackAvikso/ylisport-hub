"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import type { AwardPublicationState } from "@/awards/service";
import { setAwardStatusAction } from "./review-actions";
import { useAwardReviewBoard } from "./award-review-board";
import { awardStatusLabels, type AwardStatus } from "./award-status";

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
  title,
  state,
  stateLabel,
  note,
  children,
}: {
  eventId: string;
  reviewKey: string;
  title: string;
  state: AwardPublicationState;
  stateLabel?: string;
  note?: string;
  children: ReactNode;
}) {
  const bodyId = useId();
  const [open, setOpen] = useState(false);
  const { statuses, setStatus, canManage } = useAwardReviewBoard();
  const status = statuses[reviewKey] ?? "working";
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function updateStatus(nextStatus: AwardStatus) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await setAwardStatusAction(
          eventId,
          reviewKey,
          nextStatus,
        );
        if (result.error) {
          setError(result.error);
        } else {
          setStatus(reviewKey, nextStatus);
        }
      } catch {
        setError("Märget ei saanud salvestada. Proovi uuesti.");
      }
    });
  }

  return (
    <section className={`data-panel award-accordion${open ? " is-open" : ""}`}>
      <div className="award-accordion-header">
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
        </button>
        {canManage ? (
          <div
            aria-label={`${title}: autasustamise olek`}
            className="award-review-controls"
            role="radiogroup"
          >
            {(["working", "ready", "awarded"] as const).map((option) => (
              <label className="award-status-option" key={option}>
                <input
                  checked={status === option}
                  disabled={pending}
                  name={`award-status-${reviewKey}`}
                  onChange={() => updateStatus(option)}
                  type="radio"
                  value={option}
                />
                <span>{awardStatusLabels[option]}</span>
              </label>
            ))}
          </div>
        ) : (
          <span className="award-review-status">
            {awardStatusLabels[status]}
          </span>
        )}
        <button
          aria-controls={bodyId}
          aria-expanded={open}
          className="award-accordion-toggle award-accordion-state-toggle"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          <span className="award-accordion-state">
            <span className={`public-status ${state}`}>
              {stateLabel ?? publicationLabel(state)}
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
