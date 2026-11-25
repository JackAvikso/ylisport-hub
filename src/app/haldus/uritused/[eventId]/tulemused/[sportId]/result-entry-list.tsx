"use client";

import { AppSelect } from "@/components/app-select";
import { useEffect, useMemo, useRef, useState } from "react";
import { ResultRow } from "./result-row";
import { DeleteRegistrationForm } from "../../registreerimine/[sportId]/delete-registration-form";
import { ManualParticipantForm } from "./manual-participant-form";
import { ResultSearchInput } from "./result-search-input";
import { matchesParticipantSearch } from "@/participants/search";

type Row = {
  entryId: string;
  label: string;
  detail: string;
  members: Array<{
    id: string;
    externalId: string;
    name: string;
    sex: string;
    institution: string;
    institutionId: string;
  }>;
  isTeam: boolean;
  search: string;
  sortKey: string;
  errors: string[];
  warnings: string[];
  duplicate: boolean;
  institutionId: string;
  institutionName: string;
  category: "M" | "N" | "mixed";
  order: number;
  flags: string[];
  result: Parameters<typeof ResultRow>[0]["result"];
};

export function ResultEntryList({
  rows,
  common,
  registration,
}: {
  registration: Pick<
    Parameters<typeof ManualParticipantForm>[0],
    | "teamMinSize"
    | "teamMaxSize"
    | "teamMinWomen"
    | "allowMixedInstitutions"
    | "institutions"
  >;
  rows: Row[];
  common: Omit<
    Parameters<typeof ResultRow>[0],
    "entryId" | "label" | "detail" | "members" | "isTeam" | "result"
  > & { openToRepresentatives: boolean };
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [institution, setInstitution] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("order");
  const [issuesFirst, setIssuesFirst] = useState(false);
  const filtersLoaded = useRef(false);
  const storageKey = `result-filters:${common.eventId}:${common.sportId}`;
  useEffect(() => {
    filtersLoaded.current = false;
    let saved: {
      filter?: string;
      query?: string;
      institution?: string;
      category?: string;
      sort?: string;
      issuesFirst?: boolean;
    } | null = null;
    try {
      saved = JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null");
    } catch {
      window.sessionStorage.removeItem(storageKey);
    }
    if (saved) {
      queueMicrotask(() => {
        setFilter(saved.filter ?? "all");
        setQuery(saved.query ?? "");
        setInstitution(saved.institution ?? "");
        setCategory(saved.category ?? "");
        setSort(saved.sort ?? "order");
        setIssuesFirst(Boolean(saved.issuesFirst));
        filtersLoaded.current = true;
      });
    } else {
      filtersLoaded.current = true;
    }
  }, [storageKey]);
  useEffect(() => {
    if (!filtersLoaded.current) return;
    window.sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        filter,
        query,
        institution,
        category,
        sort,
        issuesFirst,
      }),
    );
  }, [category, filter, institution, issuesFirst, query, sort, storageKey]);
  const counts = useMemo(
    () => ({
      missing: rows.filter((row) => row.result.status === "missing").length,
      ready: rows.filter(
        (row) =>
          row.result.status === "valid" &&
          row.errors.length === 0 &&
          !row.flags.some((flag) => flag.includes("puudu")),
      ).length,
      errors: rows.filter((row) => row.errors.length > 0).length,
      dsq: rows.filter((row) => row.result.status === "dsq").length,
      dns: rows.filter((row) => row.result.status === "dns").length,
      duplicates: rows.filter((row) => row.duplicate).length,
    }),
    [rows],
  );
  const institutions = useMemo(
    () =>
      [
        ...new Map(
          rows
            .filter((row) => row.institutionId)
            .map((row) => [row.institutionId, row.institutionName]),
        ).entries(),
      ].sort((left, right) => left[1].localeCompare(right[1], "et")),
    [rows],
  );
  const extraFilters = useMemo(
    () =>
      [...new Set(rows.flatMap((row) => row.flags))].map(
        (flag) =>
          [
            flag,
            flag,
            rows.filter((row) => row.flags.includes(flag)).length,
          ] as const,
      ),
    [rows],
  );
  const shown = rows
    .filter(
      (row) =>
        (/^\d+$/.test(query.trim())
          ? row.members.some((member) =>
              matchesParticipantSearch(query, member.externalId, member.name),
            )
          : row.search
              .toLocaleLowerCase("et-EE")
              .includes(query.trim().toLocaleLowerCase("et-EE"))) &&
        (!institution || row.institutionId === institution) &&
        (!category || row.category === category) &&
        (filter === "all" ||
          (filter === "missing" && row.result.status === "missing") ||
          (filter === "ready" &&
            row.result.status === "valid" &&
            row.errors.length === 0 &&
            !row.flags.some((flag) => flag.includes("puudu"))) ||
          (filter === "errors" && row.errors.length > 0) ||
          filter === row.result.status ||
          (filter === "duplicates" && row.duplicate) ||
          row.flags.includes(filter)),
    )
    .sort((left, right) => {
      if (issuesFirst) {
        const issueOrder =
          Number(
            right.errors.length > 0 ||
              right.result.status === "missing" ||
              right.flags.some((flag) => flag.includes("puudu")),
          ) -
          Number(
            left.errors.length > 0 ||
              left.result.status === "missing" ||
              left.flags.some((flag) => flag.includes("puudu")),
          );
        if (issueOrder) return issueOrder;
      }
      if (sort === "id")
        return left.sortKey.localeCompare(right.sortKey, "et", {
          numeric: true,
          sensitivity: "base",
        });
      if (sort === "status")
        return (
          left.result.status.localeCompare(right.result.status, "et") ||
          left.order - right.order
        );
      if (sort === "start")
        return (
          (left.result.startCentiseconds ?? Number.MAX_SAFE_INTEGER) -
          (right.result.startCentiseconds ?? Number.MAX_SAFE_INTEGER)
        );
      return left.order - right.order;
    });
  function goTo(predicate: (row: Row) => boolean) {
    const target = shown.find(predicate) ?? rows.find(predicate);
    if (target)
      document
        .getElementById(`result-entry-${target.entryId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  return (
    <>
      <div className="result-filters">
        <ResultSearchInput value={query} onChange={setQuery} />
        <div className="filter-selects">
          <label>
            Kõrgkool
            <AppSelect
              value={institution}
              onChange={(event) => setInstitution(event.target.value)}
            >
              <option value="">Kõik</option>
              {institutions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </AppSelect>
          </label>
          <label>
            Sugu/arvestus
            <AppSelect
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">Kõik</option>
              <option value="M">Mehed</option>
              <option value="N">Naised</option>
              <option value="mixed">Segaarvestus</option>
            </AppSelect>
          </label>
          <label>
            Sortimine
            <AppSelect
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="order">Sisestamise järjekord</option>
              <option value="id">ID / võistkond</option>
              <option value="start">Stardiaeg</option>
              <option value="status">Staatus</option>
            </AppSelect>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={issuesFirst}
              onChange={(event) => setIssuesFirst(event.target.checked)}
            />{" "}
            Puudulikud ja vigased ette
          </label>
        </div>
        <div>
          {[
            ["all", "Kõik", rows.length],
            ["missing", "Sisestamata", counts.missing],
            ["ready", "Valmis", counts.ready],
            ["errors", "Vigadega", counts.errors],
            ["dsq", "DSQ", counts.dsq],
            ["dns", "DNS", counts.dns],
            ["duplicates", "Duplikaadid", counts.duplicates],
            ...extraFilters,
          ].map(([value, label, count]) => (
            <button
              className={filter === value ? "active" : ""}
              key={String(value)}
              onClick={() => setFilter(String(value))}
              type="button"
            >
              {label} {count}
            </button>
          ))}
        </div>
        <div className="filter-jump-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => goTo((row) => row.result.status === "missing")}
          >
            Järgmine sisestamata
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => goTo((row) => row.errors.length > 0)}
          >
            Järgmine vigane
          </button>
        </div>
      </div>
      <div className="result-entry-list">
        {shown.map((row) => (
          <div
            className={`result-entry-wrap result-entry-card${row.isTeam ? "" : " result-entry-card-individual"}`}
            id={`result-entry-${row.entryId}`}
            key={row.entryId}
          >
            {row.errors.map((error) => (
              <p className="form-error" key={error}>
                {error}
              </p>
            ))}
            {row.warnings.map((warning) => (
              <p className="row-warning" key={warning}>
                {warning}
              </p>
            ))}
            <ResultRow
              {...common}
              entryId={row.entryId}
              label={row.label}
              detail={row.detail}
              members={row.members}
              isTeam={row.isTeam}
              result={row.result}
            />
            {common.editable ? (
              <div className="result-row-actions">
                {row.isTeam ? (
                  <ManualParticipantForm
                    {...common}
                    {...registration}
                    form="team"
                    initialEntry={{
                      id: row.entryId,
                      name: row.label,
                      institutionId: row.institutionId,
                      members: row.members.map((m) => ({
                        id: m.id,
                        externalId: m.externalId,
                        fullName: m.name,
                        sex: m.sex as "M" | "N",
                        institutionId: m.institutionId,
                        institutionName: m.institution,
                      })),
                    }}
                  />
                ) : null}
                <DeleteRegistrationForm
                  eventId={common.eventId}
                  sportId={common.sportId}
                  entryId={row.entryId}
                  label={row.label}
                  resultEditor
                  team={row.isTeam}
                  neutral
                />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </>
  );
}
