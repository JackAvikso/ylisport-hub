"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";

export type PublicSearchTarget = {
  rowId: string;
  participantId: string;
  externalId: string | null;
  fullName: string | null;
  institutionName: string | null;
};

export function PublicResultSearch({
  action,
  initialQuery,
  matchCount,
  targets,
  selectedCategory,
}: {
  action: string;
  initialQuery: string;
  matchCount: number;
  targets: PublicSearchTarget[];
  selectedCategory?: "M" | "N";
}) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestions = useMemo(() => {
    const name = query.trim().toLocaleLowerCase("et-EE");
    if (!name || /^\d+$/.test(name)) return [];
    const seen = new Set<string>();
    return targets
      .filter((target) => {
        if (
          !target.fullName?.toLocaleLowerCase("et-EE").includes(name) ||
          seen.has(target.participantId)
        )
          return false;
        seen.add(target.participantId);
        return true;
      })
      .slice(0, 8);
  }, [query, targets]);

  function select(target: PublicSearchTarget) {
    const name = target.fullName ?? "";
    setQuery(name);
    setOpen(false);
    router.push(
      `${action}?q=${encodeURIComponent(name)}&person=${encodeURIComponent(target.participantId)}${selectedCategory ? `&sugu=${selectedCategory}` : ""}#otsingu-tulemused`,
    );
  }

  return (
    <form
      action={action}
      className="public-result-search"
      method="get"
      role="search"
    >
      {selectedCategory ? (
        <input name="sugu" type="hidden" value={selectedCategory} />
      ) : null}
      <label htmlFor="public-result-query">Otsi ID või nime</label>
      <div className="public-result-search-controls">
        <div className="public-result-query-field">
          <input
            aria-activedescendant={
              activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
            }
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open && suggestions.length > 0}
            autoComplete="off"
            id="public-result-query"
            name="q"
            onBlur={() => setOpen(false)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                return;
              }
              if (!open || suggestions.length === 0) return;
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveIndex((index) => (index + 1) % suggestions.length);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) =>
                  index <= 0 ? suggestions.length - 1 : index - 1,
                );
              } else if (event.key === "Enter" && activeIndex >= 0) {
                event.preventDefault();
                select(suggestions[activeIndex]);
              }
            }}
            placeholder="Näiteks 69 või Karl Tereping"
            role="combobox"
            value={query}
          />
          {open && suggestions.length > 0 ? (
            <div
              className="personal-search-suggestions"
              id={listId}
              role="listbox"
            >
              {suggestions.map((target, index) => (
                <button
                  aria-selected={index === activeIndex}
                  id={`${listId}-option-${index}`}
                  key={target.participantId}
                  onClick={() => select(target)}
                  onPointerDown={(event) => event.preventDefault()}
                  role="option"
                  type="button"
                >
                  <strong>{target.fullName}</strong>
                  <span>
                    {[target.externalId, target.institutionName]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <button className="primary-button" type="submit">
          Otsi
        </button>
        {initialQuery ? (
          <span aria-live="polite" className="public-result-match-count">
            {matchCount ? `${matchCount} vastet` : "Vasteid ei leitud"}
          </span>
        ) : null}
      </div>
    </form>
  );
}
