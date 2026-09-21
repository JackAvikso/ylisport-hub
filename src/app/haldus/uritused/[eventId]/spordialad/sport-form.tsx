"use client";

import { useActionState, useState } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { createSportAction } from "./actions";

export function SportForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState(createSportAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  const [form, setForm] = useState("individual");
  const [resultType, setResultType] = useState("points");
  const showsPoints =
    resultType === "points" || resultType === "points_and_time";
  const showsTime = resultType === "time" || resultType === "points_and_time";

  return (
    <form action={action} onSubmit={onSubmit} className="form-card sport-form">
      <input name="eventId" type="hidden" value={eventId} />
      <div className="form-grid">
        <label className="span-two">
          Spordiala nimi *
          <input name="name" defaultValue={state.fields?.name} required />
        </label>
        <fieldset className="span-two">
          <legend>Sooarvestus *</legend>
          <label className="choice-card">
            <input name="sexMode" type="radio" value="mixed" defaultChecked />
            Ühisarvestus – M ja N koos
          </label>
          <label className="choice-card">
            <input name="sexMode" type="radio" value="separate" />
            Mehed ja naised eraldi
          </label>
        </fieldset>
        <fieldset className="span-two">
          <legend>Võistlusvorm *</legend>
          <label className="choice-card">
            <input
              name="form"
              type="radio"
              value="individual"
              checked={form === "individual"}
              onChange={() => setForm("individual")}
            />
            Individuaal
          </label>
          <label className="choice-card">
            <input
              name="form"
              type="radio"
              value="team"
              checked={form === "team"}
              onChange={() => setForm("team")}
            />
            Võistkond
          </label>
        </fieldset>
        {form === "team" ? (
          <label>
            Võistkonna liikmete maksimum *
            <input
              name="teamMaxSize"
              type="number"
              min="2"
              max="10"
              defaultValue="5"
              required
            />
          </label>
        ) : null}
        <label>
          Algusaeg *
          <EstonianDateTimeInput
            name="startsAt"
            defaultValue={state.fields?.startsAt}
            required
          />
        </label>
        <label className="span-two">
          Tulemuse tüüp *
          <select
            name="resultType"
            value={resultType}
            onChange={(event) => setResultType(event.target.value)}
          >
            <option value="points">Punktid</option>
            <option value="manual_place">Koht käsitsi</option>
            <option value="time">Aeg</option>
            <option value="points_and_time">Tulemus + aeg</option>
          </select>
        </label>
        {showsPoints ? (
          <fieldset>
            <legend>Punktides on parem</legend>
            <label className="choice-card">
              <input
                name="pointsDirection"
                type="radio"
                value="descending"
                defaultChecked
              />
              Suurem tulemus
            </label>
            <label className="choice-card">
              <input name="pointsDirection" type="radio" value="ascending" />
              Väiksem tulemus
            </label>
          </fieldset>
        ) : null}
        {resultType === "points_and_time" ? (
          <fieldset>
            <legend>Esmane näitaja</legend>
            <label className="choice-card">
              <input
                name="combinedPrimary"
                type="radio"
                value="points"
                defaultChecked
              />
              Punktid
            </label>
            <label className="choice-card">
              <input name="combinedPrimary" type="radio" value="time" />
              Aeg
            </label>
          </fieldset>
        ) : null}
        {showsTime ? (
          <label className="toggle-row span-two">
            <input name="timeHasSeparateStart" type="checkbox" />
            Sisestatakse eraldi stardi- ja lõpuaeg
          </label>
        ) : null}
        <label className="toggle-row span-two">
          <input name="includeInPerformance" type="checkbox" defaultChecked />
          Arvesta kõrgkoolide paremusarvestuses
        </label>
        <label className="toggle-row span-two">
          <input name="openToRepresentatives" type="checkbox" />
          Ava kõrgkooli esindajatele registreerimiseks
        </label>
      </div>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="form-actions">
        <a
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/spordialad`}
        >
          Tühista
        </a>
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Loo spordiala"}
        </button>
      </div>
    </form>
  );
}
