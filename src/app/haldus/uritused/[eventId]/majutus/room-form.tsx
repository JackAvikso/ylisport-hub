"use client";

import { useActionState } from "react";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { saveLodgingRoomAction } from "./actions";

export function LodgingRoomForm({
  eventId,
  bookingId,
  roomId,
  capacity,
  extraBed,
  guests,
  info,
  wantsThursday,
  editable,
  expanded = false,
}: {
  eventId: string;
  bookingId: string;
  roomId: string;
  capacity: number;
  extraBed: boolean;
  guests: Record<number, string>;
  info: string;
  wantsThursday: boolean;
  editable: boolean;
  expanded?: boolean;
}) {
  const [state, action, pending] = useActionState(saveLodgingRoomAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  const slots = capacity + (extraBed ? 1 : 0);
  return (
    <form action={action} onSubmit={onSubmit} className="lodging-room-form">
      <input name="eventId" type="hidden" value={eventId} />
      <input name="bookingId" type="hidden" value={bookingId} />
      <input name="roomId" type="hidden" value={roomId} />
      <div className="lodging-guest-grid">
        {Array.from({ length: slots }, (_, index) => {
          const slot = index + 1;
          return (
            <label key={slot}>
              {slot > capacity
                ? "Lisavoodi"
                : expanded
                  ? `Ööbija ${slot}`
                  : `Koht ${slot}`}
              <input
                defaultValue={guests[slot] ?? ""}
                disabled={!editable}
                name={`guest_${slot}`}
                placeholder="Ööbija nimi"
              />
            </label>
          );
        })}
      </div>
      <label className="lodging-info-field">
        Lisainfo (vajadusel)
        {expanded ? (
          <textarea
            defaultValue={info}
            disabled={!editable}
            name="info"
            rows={3}
          />
        ) : (
          <input defaultValue={info} disabled={!editable} name="info" />
        )}
      </label>
      <label className="checkbox-label">
        <input
          defaultChecked={wantsThursday}
          disabled={!editable}
          name="wantsThursday"
          type="checkbox"
        />
        {expanded ? "Saabumine neljapäeval" : "Soovin tulla neljapäeval"}
      </label>
      {editable ? (
        <button className="secondary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Salvesta tuba"}
        </button>
      ) : null}
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
    </form>
  );
}
