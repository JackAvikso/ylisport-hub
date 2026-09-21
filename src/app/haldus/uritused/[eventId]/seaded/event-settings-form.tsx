"use client";

import { useActionState } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import type { events } from "@/db/schema";
import { deleteEventAction, updateEventSettingsAction } from "./actions";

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
      className="form-card two-column-form"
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
      <label>
        Uus logo
        <input name="logo" type="file" accept="image/png,image/jpeg" />
      </label>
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
      {event.logoPath ? (
        <label className="checkbox-label span-two">
          <input name="removeLogo" type="checkbox" /> Eemalda olemasolev logo
        </label>
      ) : null}
      {state.error ? (
        <p className="form-error span-two">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="form-success span-two">{state.success}</p>
      ) : null}
      <div className="form-actions span-two">
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Salvesta üldandmed"}
        </button>
      </div>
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
  return (
    <form action={action} className="danger-zone">
      <input name="eventId" type="hidden" value={eventId} />
      <h2>Kustuta üritus</h2>
      <p>
        See eemaldab jäädavalt kõik ürituse osalejad, spordialad,
        registreeringud, tulemused ja avalikud vaated. Taastamisvõimalust
        rakenduses ei ole.
      </p>
      <label>
        Kinnituseks sisesta täpselt „{eventName}“
        <input name="confirmation" required autoComplete="off" />
      </label>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      <button className="danger-button" disabled={pending} type="submit">
        {pending ? "Kustutan…" : "Kustuta üritus jäädavalt"}
      </button>
    </form>
  );
}
