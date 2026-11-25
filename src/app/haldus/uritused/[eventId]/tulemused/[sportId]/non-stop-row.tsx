"use client";

import { AppSelect } from "@/components/app-select";
import { preventResultNumberStepping } from "@/components/prevent-number-exponent";

import { saveNonStopResultAction } from "../actions";
import { useResultBlurSave } from "@/components/use-result-blur-save";
import { nonStopPoints } from "@/domain/non-stop";

type Props = {
  eventId: string;
  sportId: string;
  entryId: string;
  label: string;
  detail: string;
  editable: boolean;
  result: {
    version: number;
    status: "missing" | "valid" | "dsq" | "dns";
    startCentiseconds: number | null;
    finishCentiseconds: number | null;
    elapsedCentiseconds: number | null;
    shotPutCentimeters: number | null;
    longJumpCentimeters: number | null;
  };
};

function TimeFields({
  prefix,
  value,
  editable,
}: {
  prefix: "start" | "finish" | "net";
  value: number | null;
  editable: boolean;
}) {
  const labels = ["Hour", "Minute", "Second", "Hundredth"] as const;
  const defaults =
    value == null
      ? ["", "", "", ""]
      : [
          Math.floor(value / 360000),
          Math.floor((value % 360000) / 6000),
          Math.floor((value % 6000) / 100),
          value % 100,
        ];
  return (
    <fieldset
      disabled={!editable}
      className="non-stop-clock"
      data-result-time-fields
    >
      <legend>
        {prefix === "start"
          ? "Stardiaeg"
          : prefix === "finish"
            ? "Lõpuaeg"
            : "Netoaeg"}
      </legend>
      {labels.map((part, index) => (
        <label key={part}>
          {["Tund", "Minut", "Sekund", "Sajandik"][index]}
          <input
            name={`${prefix}${part}`}
            type="number"
            min="0"
            max={index === 0 ? 23 : index === 3 ? 99 : 59}
            step="1"
            onKeyDown={preventResultNumberStepping}
            defaultValue={defaults[index]}
          />
        </label>
      ))}
    </fieldset>
  );
}

export function NonStopRow({
  eventId,
  sportId,
  entryId,
  label,
  detail,
  editable,
  result,
}: Props) {
  const { formProps, error, retry } = useResultBlurSave(
    saveNonStopResultAction,
    result.version,
    editable,
  );
  const score = nonStopPoints(result);
  return (
    <article className="non-stop-row">
      <div className="result-entry-identity">
        <strong>{label}</strong>
        <small>{detail}</small>
      </div>
      <p>
        {result.status === "dsq" || result.status === "dns" ? (
          result.status.toUpperCase()
        ) : result.status === "missing" ? (
          "Tulemus puudub"
        ) : (
          <>
            Jooks {score.run} p · Kuulitõuge {score.shot} p · Kaugushüpe{" "}
            {score.jump} p · <strong>Kokku {score.total} p</strong>
          </>
        )}
      </p>
      <form {...formProps}>
        <input type="hidden" name="eventId" value={eventId} />
        <input type="hidden" name="sportId" value={sportId} />
        <input type="hidden" name="entryId" value={entryId} />
        <input type="hidden" name="version" value={result.version} />
        <label>
          Olek
          <AppSelect
            name="status"
            defaultValue={result.status === "missing" ? "valid" : result.status}
            disabled={!editable}
          >
            <option value="valid">Tulemus</option>
            <option value="missing">Tulemus puudub</option>
            <option value="dsq">DSQ</option>
            <option value="dns">DNS</option>
          </AppSelect>
        </label>
        <TimeFields
          prefix="start"
          value={result.startCentiseconds}
          editable={editable}
        />
        <TimeFields
          prefix="finish"
          value={result.finishCentiseconds}
          editable={editable}
        />
        <TimeFields
          prefix="net"
          value={result.elapsedCentiseconds}
          editable={editable}
        />
        <small className="non-stop-time-hint">
          Stardi- ja lõpuaeg arvutab netoaja. Kui need puuduvad, kasutatakse
          sisestatud netoaega.
        </small>
        <label>
          Kuulitõuge (m)
          <input
            name="shotPut"
            type="number"
            min="0"
            step="0.01"
            onKeyDown={preventResultNumberStepping}
            defaultValue={
              result.shotPutCentimeters == null
                ? ""
                : (result.shotPutCentimeters / 100).toFixed(2)
            }
            disabled={!editable}
          />
        </label>
        <label>
          Kaugushüpe (m)
          <input
            name="longJump"
            type="number"
            min="0"
            step="0.01"
            onKeyDown={preventResultNumberStepping}
            defaultValue={
              result.longJumpCentimeters == null
                ? ""
                : (result.longJumpCentimeters / 100).toFixed(2)
            }
            disabled={!editable}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}{" "}
            <button type="button" className="link-button" onClick={retry}>
              Proovi uuesti
            </button>
          </p>
        )}
      </form>
    </article>
  );
}
