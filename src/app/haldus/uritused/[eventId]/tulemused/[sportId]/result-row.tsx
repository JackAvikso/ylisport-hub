"use client";

import {
  combinedStageLabel,
  combinedStageName,
  formatCombinedStageValue,
  type CombinedStage,
} from "@/domain/combined-stages";
import { AppSelect } from "@/components/app-select";
import { preventResultNumberStepping } from "@/components/prevent-number-exponent";
import { useId, useState } from "react";
import { saveResultAction } from "../actions";
import { useResultBlurSave } from "@/components/use-result-blur-save";

type ResultType =
  "points" | "manual_place" | "time" | "points_and_time" | "combined_stages";
type RowResult = {
  status: "missing" | "valid" | "dsq" | "dns";
  points: string | null;
  isRector?: boolean;
  combinedValues?: Array<number | null> | null;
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

export function TimeFields({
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
    <fieldset className="time-fields" data-result-time-fields>
      <legend>{label}</legend>
      <label>
        Tund
        <input
          name={`${prefix}Hour`}
          type="number"
          min="0"
          onKeyDown={preventResultNumberStepping}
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
          onKeyDown={preventResultNumberStepping}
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
          onKeyDown={preventResultNumberStepping}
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
          onKeyDown={preventResultNumberStepping}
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
  combinedStages,
  allowRectorDoublePoints,
  distanceUnit,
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
  combinedStages?: CombinedStage[] | null;
  allowRectorDoublePoints?: boolean;
  distanceUnit?: string | null;
  pointsSegmentsCount: number | null;
  timeHasSeparateStart: boolean;
  editable: boolean;
}) {
  const { formProps, error, retry } = useResultBlurSave(
    saveResultAction,
    result.version,
    editable,
  );
  const [status, setStatus] = useState(
    result.status === "missing" ? "valid" : result.status,
  );
  const terminal = status === "dsq" || status === "dns";
  const placeHelpId = useId();
  const showPlaceHelp = !terminal && resultType === "manual_place";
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
      {...formProps}
      className={`result-entry-row ${isTeam ? "result-entry-team" : ""} ${error ? "row-error" : ""} ${showPlaceHelp ? "has-place-help" : ""}`}
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="sportId" type="hidden" value={sportId} />
      <input name="entryId" type="hidden" value={entryId} />
      <input name="version" type="hidden" value={result.version} />
      <div className="result-entry-identity">
        <strong>
          {isTeam ? "Võistkonna nimi: " : ""}
          {label}
        </strong>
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
      {showPlaceHelp ? (
        <span className="live-preliminary-help result-place-help">
          <button
            type="button"
            className="live-preliminary-help-icon"
            aria-label="Jagatud koha sisestamise juhis"
            aria-describedby={placeHelpId}
          >
            i
          </button>
          <span
            id={placeHelpId}
            role="tooltip"
            className="live-preliminary-help-text"
          >
            Jagatud koha korral sisesta sama koht. Näiteks kolm 15. kohta
            jagavad kohti 15.–17.; järgmine koht on 18.
          </span>
        </span>
      ) : null}
      <fieldset disabled={!editable} className="result-entry-fields">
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
        {resultType === "combined_stages" &&
        allowRectorDoublePoints &&
        !isTeam ? (
          <label className="checkbox-label">
            <input
              name="isRector"
              type="checkbox"
              defaultChecked={result.isRector}
              onChange={retry}
            />
            Rektor
          </label>
        ) : null}
        {!terminal && combinedStages?.length ? (
          <div className="combined-stage-inputs">
            {combinedStages.map((stage, index) => (
              <label key={index}>
                {combinedStageName(stage, index)} (
                {stage.kind === "distance"
                  ? (stage.unit ?? "m")
                  : combinedStageLabel(stage.kind).toLocaleLowerCase("et-EE")}
                )
                <input
                  name={"combinedStage" + index}
                  inputMode={stage.kind === "place" ? "numeric" : "decimal"}
                  placeholder={stage.kind === "time" ? "0:00,00" : undefined}
                  defaultValue={formatCombinedStageValue(
                    result.combinedValues?.[index] ?? null,
                    stage.kind,
                  )}
                />
              </label>
            ))}
          </div>
        ) : null}
        {!terminal && pointsSegmentsCount ? (
          <div className="point-segments">
            {segments.map((value, index) => (
              <label key={index}>
                Vahetulemus {index + 1}
                <input
                  name={`pointSegment_${index}`}
                  type="number"
                  step="0.0001"
                  onKeyDown={preventResultNumberStepping}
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
            {distanceUnit ? `Kaugus (${distanceUnit})` : "Punktid"}
            <input
              name="points"
              type="number"
              step="0.0001"
              onKeyDown={preventResultNumberStepping}
              defaultValue={result.points ?? ""}
            />
          </label>
        ) : null}
        {!terminal && resultType === "manual_place" ? (
          <label className="result-place-field">
            Koht
            <input
              name="manualPlace"
              type="number"
              min="1"
              step="1"
              onKeyDown={preventResultNumberStepping}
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
      {error && (
        <p className="form-error" role="alert">
          {error}{" "}
          <button type="button" className="link-button" onClick={retry}>
            Proovi uuesti
          </button>
        </p>
      )}
    </form>
  );
}
