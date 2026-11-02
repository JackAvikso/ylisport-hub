"use client";

import { useActionState } from "react";
import Link from "next/link";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { EventThemePicker } from "@/components/event-theme-picker";
import { FilePicker } from "@/components/file-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { defaultEventThemeColor } from "@/domain/event";
import { createEventAction } from "./actions";

export function EventForm({
  schools,
}: {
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
        <EventThemePicker
          value={state.fields?.themeColor ?? defaultEventThemeColor}
        />
        <fieldset className="school-selection span-two">
          <legend>Üritusel osalevad kõrgkoolid</legend>
          <p>Valikut saab hiljem ürituse seadetes muuta.</p>
          <Link href="/haldus/korgkoolid">Halda kõrgkoolide alusnimekirja</Link>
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
