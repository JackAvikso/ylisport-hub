"use client";

import { useState } from "react";
import { NonStopRow } from "./non-stop-row";
import { ResultSearchInput } from "./result-search-input";
import { matchesParticipantSearch } from "@/participants/search";

type Row = {
  entryId: string;
  label: string;
  detail: string;
  search: string;
  members: Array<{ externalId: string | null; name: string | null }>;
  result: Parameters<typeof NonStopRow>[0]["result"];
};

export function NonStopEntryList({
  rows,
  eventId,
  sportId,
  editable,
}: {
  rows: Row[];
  eventId: string;
  sportId: string;
  editable: boolean;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("et-EE");
  const matches = (row: Row) =>
    /^\d+$/.test(normalizedQuery)
      ? row.members.some((member) =>
          matchesParticipantSearch(
            normalizedQuery,
            member.externalId,
            member.name,
          ),
        )
      : row.search.toLocaleLowerCase("et-EE").includes(normalizedQuery);
  const shown = rows.filter(matches);

  return (
    <>
      <div className="result-filters">
        <ResultSearchInput value={query} onChange={setQuery} />
      </div>
      {shown.length === 0 ? (
        <p className="empty-state">Selle otsinguga tulemusi ei leitud.</p>
      ) : null}
      {rows.map((row) => (
        <div hidden={!matches(row)} key={row.entryId}>
          <NonStopRow
            key={`${row.entryId}:${row.result.version}`}
            eventId={eventId}
            sportId={sportId}
            entryId={row.entryId}
            label={row.label}
            detail={row.detail}
            editable={editable}
            result={row.result}
          />
        </div>
      ))}
    </>
  );
}
