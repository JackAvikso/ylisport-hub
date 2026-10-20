"use client";

import { AppSelect } from "@/components/app-select";
import { useActionState, useState } from "react";
import { saveResultAction } from "../actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

type ResultType = "points" | "manual_place" | "time" | "points_and_time";
type RowResult = {
  status: "missing" | "valid" | "dsq" | "dns";
  points: string | null;
  pointSegments: Array<string | null> | null;
  manualPlace: number | null;
  startCentiseconds: number | null;
  finishCentiseconds: number | null;
  version: number;
};

function timeParts(value: number | null) {
  if (value == null) return { hour: "", minute: "", second: "", hundredth: "" };
  const hour = Math.floor(value / 360_000);
  const minute = Math.floor((value % 360_000) / 6_000);
  const second = Math.floor((value % 6_000) / 100);
  const hundredth = value % 100;
  return {
    hour: String(hour),
    minute: String(minute),
    second: String(second),
    hundredth: String(hundredth).padStart(2, "0"),
  };
}

function TimeFields({
  prefix,
  label,
  value,
}: {
  prefix: string;
  label: string;
  value: number | null;
}) {
  const parts = timeParts(value);
  return (
    <fieldset className="time-fields">
      <legend>{label}</legend>
      <label>
        Tund
        <input
          name={`${prefix}Hour`}
          type="number"
          min="0"
          defaultValue={parts.hour}
        />
      </label>
      <label>
        Minut
        <input
          name={`${prefix}Minute`}
          type="number"
          min="0"
          max="59"
          defaultValue={parts.minute}
        />
      </label>
      <label>
        Sekund
        <input
          name={`${prefix}Second`}
          type="number"
          min="0"
          max="59"
          step="1"
          defaultValue={parts.second}
        />
      </label>
      <label>
        Sajandik
        <input
          name={`${prefix}Hundredth`}
          type="number"
          min="0"
          max="99"
          step="1"
          defaultValue={parts.hundredth}
        />
      </label>
    </fieldset>
  );
}

export function ResultRow({
  eventId,
  sportId,
  entryId,
  label,
  detail,
  members,
  isTeam,
  result,
  resultType,
  pointsSegmentsCount,
  timeHasSeparateStart,
  editable,
}: {
  eventId: string;
  sportId: string;
  entryId: string;
  label: string;
  detail: string;
  members: Array<{
    id: string;
    externalId: string;
    name: string;
    sex: string;
    institution: string;
  }>;
  isTeam: boolean;
  result: RowResult;
  resultType: ResultType;
  pointsSegmentsCount: number | null;
  timeHasSeparateStart: boolean;
  editable: boolean;
}) {
  const [state, action, pending] = useActionState(saveResultAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  const [status, setStatus] = useState(
    result.status === "missing" ? "valid" : result.status,
  );
  const terminal = status === "dsq" || status === "dns";
  const [segments, setSegments] = useState<string[]>(() =>
    Array.from(
      { length: pointsSegmentsCount ?? 0 },
      (_, index) => result.pointSegments?.[index] ?? "",
    ),
  );
  const partialTotal = segments.reduce(
    (sum, value) => sum + (Number(value.replace(",", ".")) || 0),
    0,
  );
  return (
    <form
      action={action}
      onSubmit={onSubmit}
      className={`result-entry-row ${isTeam ? "result-entry-team" : ""} ${state.error ? "row-error" : ""}`}
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="sportId" type="hidden" value={sportId} />
      <input name="entryId" type="hidden" value={entryId} />
      <input name="version" type="hidden" value={result.version} />
      <div className="result-entry-identity">
        <strong>{label}</strong>
        {isTeam ? (
          <div className="result-member-table">
            <div className="result-member-head">
              <span>ID</span>
              <span>Nimi</span>
              <span>Sugu</span>
              <span>Kõrgkool</span>
            </div>
            {members.map((member) => (
              <div className="result-member-item" key={member.id}>
                <span>{member.externalId}</span>
                <strong>{member.name}</strong>
                <span>{member.sex}</span>
                <span>{member.institution}</span>
              </div>
            ))}
          </div>
        ) : (
          <small>{detail}</small>
        )}
      </div>
      <fieldset disabled={!editable || pending} className="result-entry-fields">
        <label>
          Olek
          <AppSelect
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
          >
            <option value="valid">Tulemus</option>
            <option value="missing">Tulemus puudub</option>
            <option value="dsq">DSQ</option>
            <option value="dns">DNS</option>
          </AppSelect>
        </label>
        {!terminal && pointsSegmentsCount ? (
          <div className="point-segments">
            {segments.map((value, index) => (
              <label key={index}>
                Vahetulemus {index + 1}
                <input
                  name={`pointSegment_${index}`}
                  type="number"
                  step="0.0001"
                  value={value}
                  onChange={(event) =>
                    setSegments((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? event.target.value : item,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <strong>
              Jooksev summa:{" "}
              {partialTotal.toLocaleString("et-EE", {
                maximumFractionDigits: 4,
              })}
              {segments.every((value) => value !== "")
                ? " · lõppskoor"
                : " · pooleli"}
            </strong>
          </div>
        ) : !terminal &&
          (resultType === "points" || resultType === "points_and_time") ? (
          <label>
            Punktid
            <input
              name="points"
              type="number"
              step="0.0001"
              defaultValue={result.points ?? ""}
            />
          </label>
        ) : null}
        {!terminal && resultType === "manual_place" ? (
          <label>
            Koht
            <input
              name="manualPlace"
              type="number"
              min="1"
              step="1"
              defaultValue={result.manualPlace ?? ""}
            />
          </label>
        ) : null}
        {!terminal &&
        (resultType === "time" || resultType === "points_and_time") ? (
          <>
            {timeHasSeparateStart ? (
              <TimeFields
                prefix="start"
                label="Stardiaeg"
                value={result.startCentiseconds}
              />
            ) : null}
            <TimeFields
              prefix="finish"
              label={timeHasSeparateStart ? "Lõpuaeg" : "Aeg"}
              value={result.finishCentiseconds}
            />
          </>
        ) : null}
      </fieldset>
      {editable ? (
        <button className="secondary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Salvesta"}
        </button>
      ) : null}
      {state.error ? (
        <p className="form-error">{state.error}</p>
      ) : state.success ? (
        <p className="inline-success">Salvestatud</p>
      ) : null}
    </form>
  );
}
