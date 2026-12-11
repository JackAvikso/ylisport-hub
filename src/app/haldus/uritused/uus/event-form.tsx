"use client";

import { AppSelect } from "@/components/app-select";
import { defaultLodgingCatalogId } from "@/lodging/constants";
import { useActionState } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { EventThemePicker } from "@/components/event-theme-picker";
import { FilePicker } from "@/components/file-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { defaultEventThemeColor } from "@/domain/event";
import { createEventAction } from "./actions";

export function EventForm({
  schools,
  lodgingCatalogs,
}: {
  lodgingCatalogs: Array<{ id: string; name: string }>;
  schools: Array<{ id: string; fullName: string; shortName: string }>;
}) {
  const [state, action, pending] = useActionState(createEventAction, {});
  const onSubmit = usePersistentFormSubmit(action);

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      className="form-card new-event-form"
    >
      <div className="form-grid">
        <label className="span-two">
          Ürituse nimi *
          <input name="name" defaultValue={state.fields?.name} required />
        </label>
        <label>
          Avaliku aadressi lõpp *
          <input
            name="publicSlug"
            defaultValue={state.fields?.publicSlug}
            placeholder="uliopilasmangud-2026"
            aria-describedby="event-public-slug-help"
            required
          />
          <span id="event-public-slug-help" className="form-hint">
            See on ürituse avaliku lingi lõpp (näiteks /v/talimangud-2026).
            Kasuta väiketähti a–z, numbreid ja sidekriipse.
          </span>
        </label>
        <label>
          Toimumiskoht
          <input name="location" defaultValue={state.fields?.location} />
        </label>
        <label>
          Algus *
          <EstonianDateTimeInput
            name="startsAt"
            defaultValue={state.fields?.startsAt}
            required
          />
        </label>
        <label>
          Lõpp *
          <EstonianDateTimeInput
            name="endsAt"
            defaultValue={state.fields?.endsAt}
            required
          />
        </label>
        <label className="span-two">
          Kirjeldus
          <textarea
            name="description"
            defaultValue={state.fields?.description}
            rows={5}
          />
        </label>
        <div className="app-file-field span-two">
          <span className="app-file-field-label">
            Ürituse logo (PNG või JPG, kuni 2 MB)
          </span>
          <FilePicker
            name="logo"
            accept="image/png,image/jpeg"
            ariaLabel="Ürituse logo fail"
          />
        </div>

        <h2 className="span-two general-results-heading">
          Üldtulemuste seaded
        </h2>
        <label className="checkbox-label">
          <input type="checkbox" name="individualActivityTopEnabled" />
          Kuva individuaalse aktiivsuse TOP
        </label>
        <label className="checkbox-label">
          <input type="checkbox" name="individualPodiumTopEnabled" />
          Kuva individuaalse Poodiumite TOP
        </label>
        <label>
          Aktiivsusarvestuse minimaalne osalejate arv
          <input
            type="number"
            name="activityMinimumParticipants"
            min={0}
            max={100000}
            defaultValue={0}
            required
          />
        </label>
        <label>
          Üldaktiivsuse koefitsent
          <select name="activityCoefficient" defaultValue={24}>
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
            defaultChecked
          />
          Luba üritusel väärtusliku esindaja valimine
        </label>
        <EventThemePicker
          value={state.fields?.themeColor ?? defaultEventThemeColor}
        />
        <label className="span-two">
          Majutuse alusnimekiri
          <AppSelect
            name="lodgingCatalogId"
            defaultValue={defaultLodgingCatalogId}
            required
          >
            <option value="none">Üritusel ei pakuta majutust</option>
            {lodgingCatalogs.map((catalog) => (
              <option value={catalog.id} key={catalog.id}>
                {catalog.name}
              </option>
            ))}
          </AppSelect>
        </label>
        <fieldset className="school-selection span-two">
          <legend>Üritusel osalevad kõrgkoolid</legend>
          <p>Valikut saab hiljem ürituse seadetes muuta.</p>
          <div className="school-selection-grid">
            {schools.map((school) => (
              <label key={school.id} className="checkbox-label">
                <input
                  name="schoolIds"
                  type="checkbox"
                  value={school.id}
                  defaultChecked={state.selectedSchoolIds?.includes(school.id)}
                />
                <span>
                  {school.fullName} ({school.shortName})
                </span>
              </label>
            ))}
          </div>
          {schools.length === 0 ? (
            <p>
              Alusnimekirjas pole veel kõrgkoole. Saad need lisada pärast
              ürituse loomist.
            </p>
          ) : null}
        </fieldset>
      </div>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="form-actions">
        <a className="secondary-button" href="/haldus">
          Paneme cancelisse
        </a>
        <button
          className="primary-button create-event-submit"
          disabled={pending}
          type="submit"
        >
          {pending ? "Salvestan…" : "Asju ajama"}
        </button>
      </div>
    </form>
  );
}
