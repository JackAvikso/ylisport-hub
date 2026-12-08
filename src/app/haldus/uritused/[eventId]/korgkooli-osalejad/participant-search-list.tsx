"use client";

import { useId, useRef, useState } from "react";
import { matchesParticipantSearch } from "@/participants/search";

type Participant = {
  externalId: string | null;
  fullName: string | null;
  sex: "M" | "N" | null;
};

export function ParticipantSearchList({
  rows,
  initialQuery,
}: {
  rows: Participant[];
  initialQuery: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const resultsId = useId();
  const visibleRows = rows.filter(({ externalId, fullName }) =>
    matchesParticipantSearch(query, externalId, fullName),
  );

  function setSearch(value: string) {
    setQuery(value);
    const url = new URL(window.location.href);
    if (url.searchParams.has("q")) {
      url.searchParams.delete("q");
      window.history.replaceState(null, "", url);
    }
  }

  return (
    <section className="data-panel">
      <div className="representative-participant-search">
        <label htmlFor={inputId}>Otsi nime või ID järgi</label>
        <div className="representative-participant-search-field">
          <input
            id={inputId}
            ref={inputRef}
            name="q"
            type="search"
            value={query}
            aria-controls={resultsId}
            placeholder="Nimi või ID"
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
          {query ? (
            <button
              type="button"
              aria-label="Tühjenda otsing"
              onClick={() => {
                setSearch("");
                inputRef.current?.focus();
              }}
            >
              ×
            </button>
          ) : null}
        </div>
      </div>
      <div id={resultsId}>
        <p className="representative-participant-search-count" role="status">
          {visibleRows.length} osalejat
        </p>
        <div className="public-table-scroll">
          <table className="public-results-table school-participants-table">
            <colgroup>
              <col className="school-participants-id" />
              <col className="school-participants-name" />
              <col className="school-participants-sex" />
            </colgroup>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nimi</th>
                <th>Sugu</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row, index) => (
                <tr key={`${row.externalId ?? ""}-${index}`}>
                  <td>{row.externalId ?? ""}</td>
                  <td>{row.fullName ?? ""}</td>
                  <td>{row.sex ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visibleRows.length ? (
          <p>
            {query.trim()
              ? "Otsingule vastavaid osalejaid ei ole."
              : "Osalejaid ei ole veel lisatud."}
          </p>
        ) : null}
      </div>
    </section>
  );
}
