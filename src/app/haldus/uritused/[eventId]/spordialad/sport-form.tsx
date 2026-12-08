"use client";

import { CombinedStageFields } from "@/components/combined-stage-fields";
import { AppSelect } from "@/components/app-select";
import { useActionState, useState } from "react";
import { SportScheduleFields } from "@/components/sport-schedule-fields";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import {
  sportResultOptions,
  type SportResultOption,
} from "@/domain/sport-result-option";
import { SportTimeDirectionField } from "./sport-time-direction-field";
import { createSportAction } from "./actions";

export function SportForm({
  eventId,
  min,
  max,
}: {
  eventId: string;
  min?: string;
  max?: string;
}) {
  const [state, action, pending] = useActionState(createSportAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  const [form, setForm] = useState("individual");
  const [resultOption, setResultOption] = useState<SportResultOption>("points");
  const [pointsMode, setPointsMode] = useState("final");
  const isCombined =
    resultOption === "points_and_time" ||
    resultOption === "points_and_time_separate_start";
  const showsPoints =
    resultOption === "points" || resultOption === "distance" || isCombined;

  return (
    <form action={action} onSubmit={onSubmit} className="form-card sport-form">
      <input name="eventId" type="hidden" value={eventId} />
      <div className="form-grid">
        <div className="sport-form-basics span-two">
          <label>
            Spordiala nimi *
            <input name="name" defaultValue={state.fields?.name} required />
          </label>
          <SportScheduleFields min={min} max={max} required />
        </div>
        <fieldset className="sport-choice-group">
          <legend>Sooarvestus *</legend>
          <label className="choice-card">
            <input name="sexMode" type="radio" value="mixed" defaultChecked />
            Segaarvestus
          </label>
          <label className="choice-card">
            <input name="sexMode" type="radio" value="separate" />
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
                defaultValue={state.fields?.teamMaxSize ?? ""}
                required
              />
            </label>
            <label>
              Minimaalne naisosalejate arv
              <input
                name="teamMinWomen"
                type="number"
                min="0"
                max="50"
                defaultValue={state.fields?.teamMinWomen}
                placeholder="Piirang puudub"
              />
            </label>
            <label className="checkbox-label">
              <input
                name="allowMixedInstitutions"
                type="checkbox"
                defaultChecked={state.fields?.allowMixedInstitutions === "true"}
              />{" "}
              Eri kõrgkoolide liikmetega võistkonnad on ette nähtud
            </label>
          </>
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
          <SportTimeDirectionField />
        ) : null}
        {resultOption === "combined_stages" ? (
          <>
            <CombinedStageFields />
            <label className="checkbox-label span-two">
              <input type="checkbox" name="allowRectorDoublePoints" />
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
                  required
                />
              </label>
            ) : null}
          </>
        ) : null}
        {resultOption === "distance" ? (
          <label>
            Mõõtühik
            <AppSelect name="distanceUnit">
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
        {isCombined ? (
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
        <label
          className="checkbox-label span-two"
          hidden={resultOption === "combined_stages"}
        >
          <input
            type="checkbox"
            name="hasFinalRound"
            disabled={resultOption === "combined_stages"}
            defaultChecked={state.fields?.hasFinalRound === "true"}
          />{" "}
          Eelvoor ja finaal
        </label>
        <hr className="sport-form-divider span-two" />
        <label className="toggle-row span-two">
          <input name="includeInPerformance" type="checkbox" defaultChecked />
          Arvesta kõrgkoolide tulemusarvestuses
        </label>
        <label className="toggle-row span-two">
          <input name="openToRepresentatives" type="checkbox" />
          Ava kõrgkooli esindajatele registreerimiseks
        </label>
        <label className="span-two">
          Turniiritabel
          <input
            type="url"
            name="tournamentUrl"
            defaultValue={state.fields?.tournamentUrl}
            placeholder="https://"
          />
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
