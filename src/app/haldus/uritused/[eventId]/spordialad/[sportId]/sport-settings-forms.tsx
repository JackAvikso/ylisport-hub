"use client";

import { SportTimeDirectionField } from "../sport-time-direction-field";
import { CombinedStageFields } from "@/components/combined-stage-fields";
import { AppSelect } from "@/components/app-select";
import { useActionState, useState } from "react";
import { SportScheduleFields } from "@/components/sport-schedule-fields";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import {
  sportResultOptionFromSettings,
  sportResultOptions,
  type SportResultOption,
} from "@/domain/sport-result-option";
import { updateSportBaseAction, updateSportScheduleAction } from "../actions";

type SportDefaults = {
  tournamentUrl?: string | null;
  name: string;
  startsAt: string;
  sexMode: "mixed" | "separate";
  form: "individual" | "team";
  teamMaxSize: number | null;
  teamMinSize: number | null;
  teamMinWomen: number | null;
  allowMixedInstitutions: boolean;
  hasFinalRound: boolean;
  allowRectorDoublePoints: boolean;
  pointsSegmentsCount: number | null;
  resultType:
    | "points"
    | "manual_place"
    | "time"
    | "points_and_time"
    | "non_stop"
    | "combined_stages";
  distanceUnit: "cm" | "m" | null;
  pointsDirection: "ascending" | "descending" | null;
  combinedStages: import("@/domain/combined-stages").CombinedStage[] | null;
  timeDirection: "ascending" | "descending" | null;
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
  const [resultOption, setResultOption] = useState<SportResultOption>(
    sportResultOptionFromSettings(
      sport.resultType,
      sport.timeHasSeparateStart,
      sport.distanceUnit,
    ),
  );
  const [pointsMode, setPointsMode] = useState(
    sport.pointsSegmentsCount ? "segments" : "final",
  );
  const isCombined =
    resultOption === "points_and_time" ||
    resultOption === "points_and_time_separate_start";
  const showsPoints =
    resultOption === "points" || resultOption === "distance" || isCombined;

  return (
    <form action={action} onSubmit={onSubmit} className="form-card sport-form">
      <input name="eventId" type="hidden" value={eventId} />
      <input name="sportId" type="hidden" value={sportId} />
      <input name="startsAt" type="hidden" value={sport.startsAt} />
      <fieldset disabled={disabled || pending}>
        <div className="form-grid">
          <label>
            Turniiritabel
            <input
              type="url"
              name="tournamentUrl"
              defaultValue={sport.tournamentUrl ?? ""}
            />
          </label>
          <label className="span-two">
            Spordiala nimi *
            <input name="name" defaultValue={sport.name} required />
          </label>
          <fieldset className="sport-choice-group">
            <legend>Sooarvestus *</legend>
            <label className="choice-card">
              <input
                name="sexMode"
                type="radio"
                value="mixed"
                defaultChecked={sport.sexMode === "mixed"}
              />
              Segaarvestus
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
          <fieldset className="sport-choice-group">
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
            <label
              className="choice-card"
              hidden={resultOption === "combined_stages"}
            >
              <input
                name="form"
                type="radio"
                value="team"
                checked={form === "team"}
                disabled={
                  resultOption === "non_stop" ||
                  resultOption === "combined_stages"
                }
                onChange={() => setForm("team")}
              />
              Võistkond
            </label>
          </fieldset>
          {form === "team" ? (
            <>
              <label>
                Võistkonna liikmete miinimum *
                <input
                  name="teamMinSize"
                  type="number"
                  min="2"
                  max="50"
                  defaultValue={sport.teamMinSize ?? 2}
                  required
                />
              </label>
              <label>
                Võistkonna liikmete maksimum *
                <input
                  name="teamMaxSize"
                  type="number"
                  min="2"
                  max="50"
                  defaultValue={sport.teamMaxSize ?? ""}
                  required
                />
              </label>
            </>
          ) : null}
          {form === "team" ? (
            <label>
              Minimaalne naisosalejate arv
              <input
                name="teamMinWomen"
                type="number"
                min="0"
                max="50"
                defaultValue={sport.teamMinWomen ?? ""}
                placeholder="Piirang puudub"
              />
            </label>
          ) : null}
          {form === "team" ? (
            <label className="checkbox-label">
              <input
                name="allowMixedInstitutions"
                type="checkbox"
                defaultChecked={sport.allowMixedInstitutions}
              />{" "}
              Eri kõrgkoolide liikmetega võistkonnad on ette nähtud
            </label>
          ) : null}
          <label className="span-two">
            Tulemuse tüüp *
            <AppSelect
              name="resultType"
              value={resultOption}
              onChange={(event) => {
                const option = event.target.value as SportResultOption;
                setResultOption(option);
                if (option === "non_stop" || option === "combined_stages")
                  setForm("individual");
              }}
            >
              {sportResultOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </AppSelect>
          </label>
          {resultOption === "time" || resultOption === "time_separate_start" ? (
            <SportTimeDirectionField
              defaultValue={sport.timeDirection ?? undefined}
            />
          ) : null}
          {resultOption === "combined_stages" ? (
            <>
              <CombinedStageFields initial={sport.combinedStages} />
              <label className="checkbox-label span-two">
                <input
                  type="checkbox"
                  name="allowRectorDoublePoints"
                  defaultChecked={sport.allowRectorDoublePoints}
                />
                Luba rektorile määrata topelt punktid
              </label>
            </>
          ) : null}
          {resultOption === "points" ? (
            <>
              <label>
                Punktide sisestamine
                <AppSelect
                  value={pointsMode}
                  onChange={(event) => setPointsMode(event.target.value)}
                >
                  <option value="final">Lõppskoor</option>
                  <option value="segments">Vahetulemused ja lõppskoor</option>
                </AppSelect>
              </label>
              {pointsMode === "segments" ? (
                <label>
                  Vahetulemuste arv *
                  <input
                    name="pointsSegmentsCount"
                    type="number"
                    min="2"
                    max="30"
                    defaultValue={sport.pointsSegmentsCount ?? undefined}
                    required
                  />
                </label>
              ) : null}
            </>
          ) : null}
          {resultOption === "distance" ? (
            <label>
              Mõõtühik
              <AppSelect
                name="distanceUnit"
                defaultValue={sport.distanceUnit ?? "m"}
              >
                <option value="m">m</option>
                <option value="cm">cm</option>
              </AppSelect>
            </label>
          ) : null}
          {showsPoints ? (
            <fieldset>
              <legend>
                {resultOption === "distance"
                  ? "Parem tulemus"
                  : "Punktides on parem"}
              </legend>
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
          {isCombined ? (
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
          <label
            className="checkbox-label span-two"
            hidden={resultOption === "combined_stages"}
          >
            <input
              type="checkbox"
              name="hasFinalRound"
              disabled={resultOption === "combined_stages"}
              defaultChecked={sport.hasFinalRound}
            />{" "}
            Eelvoor ja finaal
          </label>
          <hr className="sport-form-divider span-two" />
          <label className="toggle-row span-two">
            <input
              name="includeInPerformance"
              type="checkbox"
              defaultChecked={sport.includeInPerformance}
            />
            Arvesta kõrgkoolide tulemusarvestuses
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
        <p className="form-note">Põhiseadeid ei saa praegu muuta.</p>
      ) : null}
      {state.confirmation ? (
        <section className="form-note" role="alert">
          <p>
            {state.confirmation.entries} registreeringut ja nende liikmed
            säilivad.
          </p>
          <p>
            {state.confirmation.affectedResults} tulemuse juures eemaldatakse
            uue seadistusega sobimatud andmed. Sobivad tulemuse osad säilivad.
          </p>
          {state.confirmation.problems.length > 0 && (
            <>
              <p>Parandamist vajavad registreeringud:</p>
              <ul>
                {state.confirmation.problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </>
          )}
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="confirmSettingsChange"
              value={state.confirmation.token}
              required
              key={state.confirmation.token}
            />
            Kinnitan seadistuse muutmise ja eespool kirjeldatud mõju.
          </label>
        </section>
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
            {pending
              ? "Salvestan…"
              : state.confirmation?.affectedResults
                ? "Muuda seadistust ja tühjenda sobimatud tulemused"
                : "Salvesta põhiseaded"}
          </button>
        </div>
      ) : null}
    </form>
  );
}

export function SportScheduleForm({
  min,
  max,
  eventId,
  sportId,
  startsAt,
  endsAt,
}: {
  eventId: string;
  sportId: string;
  startsAt: string;
  endsAt?: string;
  min?: string;
  max?: string;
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
      <SportScheduleFields
        startsAt={startsAt}
        endsAt={endsAt}
        min={min}
        max={max}
      />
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
