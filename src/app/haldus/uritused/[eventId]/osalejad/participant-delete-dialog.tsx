"use client";

import { useRef, useState } from "react";
import {
  getParticipantDeletePreviewAction,
  type ParticipantDeletePreview,
} from "./actions";
import { DeleteParticipantForm } from "./[participantId]/delete-form";

export function ParticipantDeleteDialog({
  eventId,
  participantId,
  participantName,
}: {
  eventId: string;
  participantId: string;
  participantName: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<ParticipantDeletePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const titleId = `participant-delete-title-${participantId}`;
  const descriptionId = `participant-delete-description-${participantId}`;

  async function openDialog() {
    setPreview(null);
    setError(null);
    setLoading(true);
    dialogRef.current?.showModal();
    try {
      const result = await getParticipantDeletePreviewAction(
        eventId,
        participantId,
      );
      if ("error" in result) setError(result.error);
      else setPreview(result);
    } catch {
      setError("Osaleja kustutamise andmeid ei saanud laadida.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button className="danger-link" onClick={openDialog} type="button">
        Kustuta
      </button>
      <dialog
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        className="event-delete-dialog participant-delete-dialog"
        onClose={() => {
          setPreview(null);
          setError(null);
        }}
        ref={dialogRef}
      >
        <h2 id={titleId}>
          Kustuta {preview?.participantName ?? participantName}
        </h2>
        <p id={descriptionId}>
          Osaleja eemaldatakse kõigist registreeringutest ja tulemustest.
          Mõjutatud lõplikud alad avatakse uuesti ning võetakse avalikust maha.
        </p>
        {loading ? <p role="status">Laen seotud andmeid…</p> : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {preview ? (
          <>
            <p>ID {preview.externalId}</p>
            <div className="impact-summary">
              <strong>{preview.sports.length} mõjutatud spordiala</strong>
              <strong>
                {preview.sports.reduce((sum, sport) => sum + sport.entries, 0)}{" "}
                registreeringut
              </strong>
              <strong>
                {preview.sports.reduce((sum, sport) => sum + sport.results, 0)}{" "}
                tulemust
              </strong>
            </div>
            {preview.sports.length ? (
              <ul>
                {preview.sports.map((sport) => (
                  <li key={sport.sportId}>
                    {sport.sportName}: {sport.entries} registreeringut,{" "}
                    {sport.results} tulemust
                    {sport.lifecycle === "final"
                      ? " · lõplik tulemus avatakse uuesti"
                      : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Seotud spordialasid ei ole.</p>
            )}
            {preview.activeLocks.length ? (
              <div className="blocking-message" role="alert">
                <strong>Kustutamine on praegu blokeeritud.</strong>
                {preview.activeLocks.map((lock) => (
                  <span key={lock.sportId}>
                    {lock.sportName} – sisestab {lock.username}
                  </span>
                ))}
              </div>
            ) : null}
            <DeleteParticipantForm
              eventId={eventId}
              participantId={participantId}
              confirmationText={preview.confirmationText}
              disabled={preview.activeLocks.length > 0}
              onCancel={() => dialogRef.current?.close()}
            />
          </>
        ) : (
          <button
            className="secondary-button"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Tagasi
          </button>
        )}
      </dialog>
    </>
  );
}
