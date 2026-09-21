"use client";

import { useMemo, useState } from "react";

export type PublicSearchTarget = {
  rowId: string;
  label: string;
  search: string;
};

export function PublicResultSearch({
  targets,
}: {
  targets: PublicSearchTarget[];
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const matches = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("et-EE");
    return normalized
      ? targets.filter((target) =>
          target.search.toLocaleLowerCase("et-EE").includes(normalized),
        )
      : [];
  }, [query, targets]);

  function show(index: number) {
    if (matches.length === 0) return;
    const next = (index + matches.length) % matches.length;
    document
      .querySelectorAll(".public-results-table tr.highlighted")
      .forEach((node) => node.classList.remove("highlighted"));
    const element = document.getElementById(matches[next].rowId);
    element?.classList.add("highlighted");
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
    setActiveIndex(next);
  }

  return (
    <div className="public-result-search">
      <label>
        Otsi ID või nime
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          placeholder="Näiteks 1042 või Mari Maasik"
        />
      </label>
      <button className="primary-button" type="button" onClick={() => show(0)}>
        Näita vastet
      </button>
      {matches.length > 1 ? (
        <>
          <button
            className="secondary-button"
            type="button"
            onClick={() => show(activeIndex - 1)}
          >
            Eelmine
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => show(activeIndex + 1)}
          >
            Järgmine
          </button>
        </>
      ) : null}
      <span>
        {query
          ? matches.length
            ? `${activeIndex + 1} / ${matches.length} vastet`
            : "Vasteid ei leitud"
          : ""}
      </span>
    </div>
  );
}
