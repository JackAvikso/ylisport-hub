"use client";
import { SchoolName } from "@/components/school-name";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { canSearchParticipant } from "@/participants/search";

type Suggestion = {
  id: string;
  externalId: string | null;
  fullName: string | null;
  institutionName: string | null;
};

export function PersonalResultSearch({
  slug,
  initialQuery,
}: {
  slug: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const search = query.trim();
    if (!open || !canSearchParticipant(search) || /^\d+$/.test(search)) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/public/${encodeURIComponent(slug)}/search-suggestions?q=${encodeURIComponent(search)}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const data = (await response.json()) as { suggestions: Suggestion[] };
        setSuggestions(data.suggestions);
        setActiveIndex(-1);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setSuggestions([]);
        }
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, slug]);

  function select(suggestion: Suggestion) {
    const value = suggestion.externalId || suggestion.fullName || "";
    setQuery(value);
    setOpen(false);
    router.push(
      `/v/${encodeURIComponent(slug)}?q=${encodeURIComponent(value)}&person=${encodeURIComponent(suggestion.id)}`,
    );
  }

  return (
    <form action={`/v/${slug}`} method="get" role="search">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </svg>
      <input
        aria-autocomplete="list"
        aria-controls="personal-result-suggestions"
        aria-expanded={open && suggestions.length > 0}
        aria-activedescendant={
          activeIndex >= 0 ? `personal-result-option-${activeIndex}` : undefined
        }
        autoComplete="off"
        name="q"
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setQuery(event.target.value);
          setSuggestions([]);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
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
      <button className="primary-button" type="submit">
        Otsi
      </button>
      {open && suggestions.length > 0 ? (
        <div
          className="personal-search-suggestions"
          id="personal-result-suggestions"
          role="listbox"
        >
          {suggestions.map((suggestion, index) => (
            <button
              aria-selected={index === activeIndex}
              id={`personal-result-option-${index}`}
              key={suggestion.id}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => select(suggestion)}
              role="option"
              type="button"
            >
              <strong>{suggestion.fullName || "Nimi puudub"}</strong>
              <span>
                {suggestion.externalId}{" "}
                <SchoolName name={suggestion.institutionName} />
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </form>
  );
}
