"use client";
import { useState, type ReactNode } from "react";
import { AppSelect } from "@/components/app-select";
import { preventResultNumberStepping } from "@/components/prevent-number-exponent";
import { useResultBlurSave } from "@/components/use-result-blur-save";
import { saveFinalRoundAction } from "../actions";
import { TimeFields } from "./result-row";
import type {
  FinalRoundResult,
  ResultRankingConfig,
} from "@/domain/results-ranking";

type Row = {
  entryId: string;
  label: string;
  version: number;
  qualified: boolean;
  result: FinalRoundResult | null;
};
function FinalRoundRow({
  row,
  eventId,
  sportId,
  resultType,
  editable,
}: {
  row: Row;
  eventId: string;
  sportId: string;
  resultType: ResultRankingConfig["resultType"];
  editable: boolean;
}) {
  const { formProps, error, retry } = useResultBlurSave(
    saveFinalRoundAction,
    row.version,
    editable,
  );
  const [qualified, setQualified] = useState(row.qualified);
  const [status, setStatus] = useState(row.result?.status ?? "waiting");
  return (
    <form {...formProps} className="form-card final-round-row">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="sportId" value={sportId} />
      <input type="hidden" name="entryId" value={row.entryId} />
      <input type="hidden" name="version" value={row.version} />
      <strong>{row.label}</strong>
      <fieldset disabled={!editable} className="form-grid">
        <label className="checkbox-label">
          <input
            type="checkbox"
            name="finalQualified"
            checked={qualified}
            onChange={(event) => setQualified(event.target.checked)}
          />{" "}
          Finaali
        </label>
        {qualified && (
          <>
            <label>
              Finaali olek
              <AppSelect
                name="finalStatus"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as typeof status)
                }
              >
                <option value="waiting">Ootab finaalitulemust</option>
                <option value="valid">Finaalitulemus</option>
                <option value="dns">Ei osalenud finaalis</option>
              </AppSelect>
            </label>
            {status === "valid" && (
              <>
                {(resultType === "points" ||
                  resultType === "points_and_time" ||
                  resultType === "non_stop") && (
                  <label>
                    Finaali punktid
                    <input
                      name="finalPoints"
                      type="number"
                      step="0.0001"
                      defaultValue={row.result?.points ?? ""}
                      onKeyDown={preventResultNumberStepping}
                    />
                  </label>
                )}
                {resultType === "manual_place" && (
                  <label>
                    Koht finaalis
                    <input
                      name="finalPlace"
                      type="number"
                      min="1"
                      step="1"
                      defaultValue={row.result?.manualPlace ?? ""}
                      onKeyDown={preventResultNumberStepping}
                    />
                  </label>
                )}
                {(resultType === "time" ||
                  resultType === "points_and_time") && (
                  <TimeFields
                    prefix="final"
                    label="Finaaliaeg"
                    value={row.result?.elapsedCentiseconds ?? null}
                  />
                )}
              </>
            )}
          </>
        )}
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
export function FinalRoundPanel({
  rows,
  ...common
}: {
  rows: Row[];
  eventId: string;
  sportId: string;
  resultType: ResultRankingConfig["resultType"];
  editable: boolean;
}) {
  const [onlyFinalists, setOnlyFinalists] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <section className="section-stack">
      <h2>Finaal</h2>
      <p className="muted">
        Märgi eelvooru järel finaali pääsenud. „Finaali“ ilmub avaldatud
        tulemustes nime kõrvale. Kui kõigi finalistide tulemus või
        mitteosalemine on salvestatud, järjestatakse finalistid finaalitulemuse
        ja ülejäänud eelvooru tulemuse järgi.
      </p>
      <div className="form-grid">
        <label>
          Otsi nime või ID järgi
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={onlyFinalists}
            onChange={(event) => setOnlyFinalists(event.target.checked)}
          />{" "}
          Ainult finaali märgitud
        </label>
      </div>
      {rows
        .filter(
          (row) =>
            (!onlyFinalists || row.qualified) &&
            row.label
              .toLocaleLowerCase("et-EE")
              .includes(query.toLocaleLowerCase("et-EE")),
        )
        .map((row) => (
          <FinalRoundRow key={row.entryId} row={row} {...common} />
        ))}
    </section>
  );
}

export function ResultRoundTabs({
  enabled,
  children,
  final,
}: {
  enabled: boolean;
  children: ReactNode;
  final: ReactNode;
}) {
  const [round, setRound] = useState("preliminary");
  if (!enabled) return children;
  return (
    <div>
      <nav className="report-tabs" aria-label="Tulemuste voor">
        <button
          type="button"
          className={
            round === "preliminary" ? "primary-button" : "secondary-button"
          }
          aria-pressed={round === "preliminary"}
          onClick={() => setRound("preliminary")}
        >
          Eelvoor
        </button>
        <button
          type="button"
          className={round === "final" ? "primary-button" : "secondary-button"}
          aria-pressed={round === "final"}
          onClick={() => setRound("final")}
        >
          Finaali valik ja tulemused
        </button>
      </nav>
      <div hidden={round !== "preliminary"}>{children}</div>
      <div hidden={round !== "final"}>{final}</div>
    </div>
  );
}
