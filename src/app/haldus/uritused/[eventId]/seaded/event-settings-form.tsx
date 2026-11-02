"use client";

import { useActionState, useEffect, useRef } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { EventThemePicker } from "@/components/event-theme-picker";
import { FilePicker } from "@/components/file-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import type { events } from "@/db/schema";
import {
  deleteEventAction,
  updateActivityMinimumAction,
  updateEventSettingsAction,
} from "./actions";

type Event = typeof events.$inferSelect;
function localValue(value: Date | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Tallinn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(value)
    .replace(" ", "T");
}

export function EventSettingsForm({ event }: { event: Event }) {
  const [state, action, pending] = useActionState(
    updateEventSettingsAction,
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form
      action={action}
      onSubmit={onSubmit}
      className="form-card two-column-form event-settings-form"
    >
      <input name="eventId" type="hidden" value={event.id} />
      <label>
        Ürituse nimi *<input name="name" required defaultValue={event.name} />
      </label>
      <label>
        Avaliku aadressi lõpp *
        <input
          name="publicSlug"
          required
          defaultValue={event.publicSlug}
          pattern="[a-z0-9-]+"
        />
      </label>
      <label>
        Toimumiskoht
        <input name="location" defaultValue={event.location ?? ""} />
      </label>
      <fieldset className="event-logo-field">
        <legend>Lisa logo</legend>
        <FilePicker
          name="logo"
          accept="image/png,image/jpeg"
          ariaLabel="Ürituse logo fail"
        />
        {event.logoPath ? (
          <label className="event-logo-remove checkbox-label">
            <input name="removeLogo" type="checkbox" />
            Eemalda olemasolev logo
          </label>
        ) : null}
      </fieldset>
      <label>
        Algus
        <EstonianDateTimeInput
          name="startsAt"
          defaultValue={localValue(event.startsAt)}
        />
      </label>
      <label>
        Lõpp
        <EstonianDateTimeInput
          name="endsAt"
          defaultValue={localValue(event.endsAt)}
        />
      </label>
      <label className="span-two">
        Kirjeldus
        <textarea
          name="description"
          rows={5}
          defaultValue={event.description ?? ""}
        />
      </label>
      <EventThemePicker value={event.themeColor} />
      {state.error ? (
        <p className="form-error span-two" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success span-two" role="status">
          {state.success}
        </p>
      ) : null}
      <div className="form-actions span-two">
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Salvesta üldandmed"}
        </button>
      </div>
    </form>
  );
}

export function ActivityMinimumForm({ event }: { event: Event }) {
  const [state, action, pending] = useActionState(
    updateActivityMinimumAction,
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form action={action} className="activity-minimum-form" onSubmit={onSubmit}>
      <input name="eventId" type="hidden" value={event.id} />
      <label>
        Minimaalne osalejate arv
        <input
          defaultValue={event.activityMinimumParticipants}
          max={100000}
          min={0}
          name="minimumParticipants"
          required
          type="number"
        />
      </label>
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Määra minimaalne osalejate arv"}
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
  );
}

export function DeleteEventForm({
  eventId,
  eventName,
}: {
  eventId: string;
  eventName: string;
}) {
  const [state, action, pending] = useActionState(deleteEventAction, {});
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (state.error && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [state.error]);

  return (
    <>
      <section className="danger-zone">
        <h2>Kustuta üritus</h2>
        <p>
          Ürituse kustutamisega kustutatakse ka kõik sellega seotud andmed.
          Taastamisvõimalust rakenduses ei ole.
        </p>
        <button
          className="danger-button"
          onClick={() => dialogRef.current?.showModal()}
          type="button"
        >
          Kustuta üritus
        </button>
      </section>
      <dialog
        aria-labelledby="event-delete-dialog-title"
        aria-describedby="event-delete-dialog-description"
        className="event-delete-dialog"
        ref={dialogRef}
      >
        <form action={action} data-no-unsaved-warning>
          <input name="eventId" type="hidden" value={eventId} />
          <h2 id="event-delete-dialog-title">
            Kas oled kindel, et soovid ürituse kustutada?
          </h2>
          <p id="event-delete-dialog-description">
            Ürituse „{eventName}“ kustutamisega kustutatakse ka kõik sellega
            seotud andmed. Seda toimingut ei saa tagasi võtta.
          </p>
          <label>
            Kinnituseks sisesta täpselt „{eventName}“
            <input name="confirmation" required autoComplete="off" />
          </label>
          {state.error ? (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          ) : null}
          <div className="event-delete-dialog-actions">
            <button
              className="secondary-button"
              disabled={pending}
              onClick={() => dialogRef.current?.close()}
              type="button"
            >
              Loobu
            </button>
            <button className="danger-button" disabled={pending} type="submit">
              {pending ? "Kustutan…" : "Kustuta üritus"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
