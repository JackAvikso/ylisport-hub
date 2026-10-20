"use client";

import { useEffect, useId, useState } from "react";

type Suggestion = {
  id: string;
  externalId: string | null;
  fullName: string | null;
  institutionName: string | null;
};

export function EventParticipantNameInput({
  eventId,
  value,
  defaultValue = "",
  onChange,
  name,
  placeholder = "Otsi ID või nime",
}: {
  eventId: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  placeholder?: string;
}) {
  const listId = useId();
  const [localValue, setLocalValue] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const query = value ?? localValue;

  useEffect(() => {
    const search = query.trim();
    if (!open || search.length < 2 || /^\d+$/.test(search)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/events/${encodeURIComponent(eventId)}/participants/search?q=${encodeURIComponent(search)}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const data = (await response.json()) as { participants: Suggestion[] };
        setSuggestions(data.participants.filter((person) => person.fullName));
        setActiveIndex(-1);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setSuggestions([]);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [eventId, open, query]);

  function update(next: string) {
    if (value === undefined) setLocalValue(next);
    onChange?.(next);
    setSuggestions([]);
    setActiveIndex(-1);
  }

  function select(person: Suggestion) {
    update(person.fullName ?? "");
    setOpen(false);
  }

  return (
    <div className="event-participant-search">
      <input
        aria-activedescendant={
          activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
        }
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open && suggestions.length > 0}
        aria-label="Otsi ID või nime"
        autoComplete="off"
        name={name}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          update(event.target.value);
          setOpen(true);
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
        placeholder={placeholder}
        role="combobox"
        value={query}
      />
      {open && suggestions.length > 0 && !/^\d+$/.test(query.trim()) ? (
        <div
          className="event-participant-suggestions"
          id={listId}
          role="listbox"
        >
          {suggestions.map((person, index) => (
            <button
              aria-selected={index === activeIndex}
              id={`${listId}-option-${index}`}
              key={person.id}
              onClick={() => select(person)}
              onPointerDown={(event) => event.preventDefault()}
              role="option"
              type="button"
            >
              <strong>{person.fullName}</strong>
              <span>
                {[person.externalId, person.institutionName]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
