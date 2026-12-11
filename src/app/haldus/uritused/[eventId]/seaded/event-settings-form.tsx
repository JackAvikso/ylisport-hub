"use client";

import { EstonianTimeInput } from "@/components/estonian-time-input";

import { AppSelect } from "@/components/app-select";
import { useActionState, useEffect, useRef, useState } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { EventThemePicker } from "@/components/event-theme-picker";
import { FilePicker } from "@/components/file-picker";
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
    hourCycle: "h23",
  })
    .format(value)
    .replace(" ", "T");
}

export function EventSettingsForm({
  event,
  lodgingCatalogs,
  hasLodgingGuests,
}: {
  event: Event;
  hasLodgingGuests: boolean;
  lodgingCatalogs: Array<{ id: string; name: string }>;
}) {
  const [lodgingChoice, setLodgingChoice] = useState(
    event.lodgingEnabled ? event.lodgingCatalogId : "none",
  );
  const [allowValuableParticipant, setAllowValuableParticipant] = useState(
    event.allowValuableParticipant,
  );
  const [deadlineDate = "", deadlineTime = ""] = localValue(
    event.valuableParticipantDeadline,
  ).split("T");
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
      <label>
        Majutuse alusnimekiri
        <AppSelect
          name="lodgingCatalogId"
          value={lodgingChoice}
          onChange={(e) => setLodgingChoice(e.target.value)}
          required
        >
          <option value="none">Üritusel ei pakuta majutust</option>
          {lodgingCatalogs.map((catalog) => (
            <option key={catalog.id} value={catalog.id}>
              {catalog.name}
            </option>
          ))}
        </AppSelect>
      </label>

      <label className="checkbox-label">
        <input
          type="checkbox"
          name="representativeBillingEnabled"
          defaultChecked={event.representativeBillingEnabled}
        />
        Kuva arveldamine esindaja vaates
      </label>

      {hasLodgingGuests &&
      lodgingChoice !==
        (event.lodgingEnabled ? event.lodgingCatalogId : "none") ? (
        <div className="span-two" role="alert">
          <p>
            Hoiatus: inimesi on juba tubadesse määratud. Majutuse
            väljalülitamine peidab majutusvaate, kuid säilitab määrangud. Teise
            alusnimekirja valimine on olemasolevate majutuskohtade korral
            blokeeritud.
          </p>
          <label className="checkbox-label">
            <input
              key={lodgingChoice}
              type="checkbox"
              name="confirmLodgingChange"
              required
            />
            Kinnitan majutuse seade muutmise
          </label>
        </div>
      ) : null}
      <h2 className="span-two general-results-heading">Üldtulemuste seaded</h2>
      <label className="checkbox-label">
        <input
          type="checkbox"
          name="individualActivityTopEnabled"
          defaultChecked={event.individualActivityTopEnabled}
        />
        Kuva individuaalse aktiivsuse TOP
      </label>
      <label className="checkbox-label">
        <input
          type="checkbox"
          name="individualPodiumTopEnabled"
          defaultChecked={event.individualPodiumTopEnabled}
        />
        Kuva individuaalse Poodiumite TOP
      </label>
      <div className="activity-minimum-setting">
        <div className="activity-minimum-label">
          <label htmlFor="activity-minimum-participants">
            Aktiivsusarvestuse minimaalne osalejate arv
          </label>
          <span className="live-preliminary-help">
            <button
              type="button"
              className="live-preliminary-help-icon"
              aria-label="Aktiivsusarvestuse osalejate alampiiri info"
              aria-describedby="activity-minimum-help"
            >
              i
            </button>
            <span
              id="activity-minimum-help"
              role="tooltip"
              className="live-preliminary-help-text"
            >
              Määra, mitu osalejat peab kõrgkoolil vähemalt olema, et ta kuuluks
              aktiivsusarvestusse. Väiksema osalejate arvuga koolid kuvatakse
              väljaspool arvestust.
            </span>
          </span>
        </div>
        <input
          id="activity-minimum-participants"
          type="number"
          name="activityMinimumParticipants"
          min={0}
          max={100000}
          defaultValue={event.activityMinimumParticipants}
          required
        />
      </div>
      <label>
        Üldaktiivsuse koefitsent
        <select
          name="activityCoefficient"
          defaultValue={event.activityCoefficient}
        >
          <option value="0">Üldaktiivsust ei arvestata</option>
          <option value="12">12p</option>
          <option value="24">24p</option>
          <option value="36">36p</option>
        </select>
      </label>
      <label className="checkbox-label span-two">
        <input
          name="allowValuableParticipant"
          type="checkbox"
          checked={allowValuableParticipant}
          onChange={(input) =>
            setAllowValuableParticipant(input.target.checked)
          }
        />
        Luba üritusel väärtusliku esindaja valimine
      </label>
      {allowValuableParticipant ? (
        <>
          <label>
            Valimise tähtaja kuupäev
            <input
              type="date"
              lang="et-EE"
              name="valuableParticipantDeadlineDate"
              defaultValue={deadlineDate}
            />
          </label>
          <label>
            Valimise tähtaja kellaaeg
            <EstonianTimeInput
              name="valuableParticipantDeadlineTime"
              defaultValue={deadlineTime}
            />
          </label>
        </>
      ) : null}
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
