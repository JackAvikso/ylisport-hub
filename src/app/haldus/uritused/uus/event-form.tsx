"use client";

import { useActionState } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { EventThemePicker } from "@/components/event-theme-picker";
import { FilePicker } from "@/components/file-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { defaultEventThemeColor } from "@/domain/event";
import { createEventAction } from "./actions";

export function EventForm() {
  const [state, action, pending] = useActionState(createEventAction, {});
  const onSubmit = usePersistentFormSubmit(action);

  return (
    <form action={action} onSubmit={onSubmit} className="form-card">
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
            required
          />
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
      </div>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="form-actions">
        <a className="secondary-button" href="/haldus">
          Tühista
        </a>
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Loo üritus"}
        </button>
      </div>
    </form>
  );
}
