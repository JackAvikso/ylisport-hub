"use client";

import { useActionState, useState } from "react";
import { EstonianDateTimeInput } from "@/components/estonian-date-time-input";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { updateSportBaseAction, updateSportScheduleAction } from "../actions";

type SportDefaults = {
  name: string;
  startsAt: string;
  sexMode: "mixed" | "separate";
  form: "individual" | "team";
  teamMaxSize: number | null;
  resultType: "points" | "manual_place" | "time" | "points_and_time";
  pointsDirection: "ascending" | "descending" | null;
  combinedPrimary: "points" | "time" | null;
  timeHasSeparateStart: boolean;
  includeInPerformance: boolean;
  openToRepresentatives: boolean;
};

export function SportBaseSettingsForm({
  eventId,
  sportId,
  sport,
  disabled,
}: {
  eventId: string;
  sportId: string;
  sport: SportDefaults;
  disabled: boolean;
}) {
  const [state, action, pending] = useActionState(updateSportBaseAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  const [form, setForm] = useState(sport.form);
  const [resultType, setResultType] = useState(sport.resultType);
  const showsPoints =
    resultType === "points" || resultType === "points_and_time";
  const showsTime = resultType === "time" || resultType === "points_and_time";

  return (
    <form action={action} onSubmit={onSubmit} className="form-card sport-form">
      <input name="eventId" type="hidden" value={eventId} />
      <input name="sportId" type="hidden" value={sportId} />
      <input name="startsAt" type="hidden" value={sport.startsAt} />
      <fieldset disabled={disabled || pending}>
        <div className="form-grid">
          <label className="span-two">
            Spordiala nimi *
            <input name="name" defaultValue={sport.name} required />
          </label>
          <fieldset className="span-two">
            <legend>Sooarvestus *</legend>
            <label className="choice-card">
              <input
                name="sexMode"
                type="radio"
                value="mixed"
                defaultChecked={sport.sexMode === "mixed"}
              />
              Ühisarvestus – M ja N koos
            </label>
            <label className="choice-card">
              <input
                name="sexMode"
                type="radio"
                value="separate"
                defaultChecked={sport.sexMode === "separate"}
              />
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
                defaultValue={sport.teamMaxSize ?? 5}
                required
              />
            </label>
          ) : null}
          <label className="span-two">
            Tulemuse tüüp *
            <select
              name="resultType"
              value={resultType}
              onChange={(event) =>
                setResultType(event.target.value as SportDefaults["resultType"])
              }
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
                  defaultChecked={sport.pointsDirection !== "ascending"}
                />
                Suurem tulemus
              </label>
              <label className="choice-card">
                <input
                  name="pointsDirection"
                  type="radio"
                  value="ascending"
                  defaultChecked={sport.pointsDirection === "ascending"}
                />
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
                  defaultChecked={sport.combinedPrimary !== "time"}
                />
                Punktid
              </label>
              <label className="choice-card">
                <input
                  name="combinedPrimary"
                  type="radio"
                  value="time"
                  defaultChecked={sport.combinedPrimary === "time"}
                />
                Aeg
              </label>
            </fieldset>
          ) : null}
          {showsTime ? (
            <label className="toggle-row span-two">
              <input
                name="timeHasSeparateStart"
                type="checkbox"
                defaultChecked={sport.timeHasSeparateStart}
              />
              Sisestatakse eraldi stardi- ja lõpuaeg
            </label>
          ) : null}
          <label className="toggle-row span-two">
            <input
              name="includeInPerformance"
              type="checkbox"
              defaultChecked={sport.includeInPerformance}
            />
            Arvesta kõrgkoolide paremusarvestuses
          </label>
          <label className="toggle-row span-two">
            <input
              name="openToRepresentatives"
              type="checkbox"
              defaultChecked={sport.openToRepresentatives}
            />
            Ava kõrgkooli esindajatele registreerimiseks
          </label>
        </div>
      </fieldset>
      {disabled ? (
        <p className="form-note">
          Põhiseaded lukustusid esimese osaluse loomisel. Neid ei saa enam
          muuta.
        </p>
      ) : null}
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
      {!disabled ? (
        <div className="form-actions">
          <button className="primary-button" disabled={pending} type="submit">
            {pending ? "Salvestan…" : "Salvesta põhiseaded"}
          </button>
        </div>
      ) : null}
    </form>
  );
}

export function SportScheduleForm({
  eventId,
  sportId,
  startsAt,
}: {
  eventId: string;
  sportId: string;
  startsAt: string;
}) {
  const [state, action, pending] = useActionState(
    updateSportScheduleAction,
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form
      action={action}
      onSubmit={onSubmit}
      className="form-card compact-form"
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="sportId" type="hidden" value={sportId} />
      <label>
        Spordiala algusaeg
        <EstonianDateTimeInput
          name="startsAt"
          defaultValue={startsAt}
          required
        />
      </label>
      {state.error ? (
        <>
          <p className="form-error" role="alert">
            {state.error}
          </p>
          <label className="toggle-row">
            <input name="confirmReopen" type="checkbox" />
            Kinnitan registreerimise uuesti avamise
          </label>
        </>
      ) : null}
      {state.success ? (
        <p className="form-success" role="status">
          {state.success}
        </p>
      ) : null}
      <div className="form-actions">
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Salvesta algusaeg"}
        </button>
      </div>
    </form>
  );
}
