"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EventParticipantNameInput } from "@/components/event-participant-name-input";

export function ParticipantFilters({
  eventId,
  initialSearch,
  initialErrorsOnly,
  shown,
  total,
}: {
  eventId: string;
  initialSearch: string;
  initialErrorsOnly: boolean;
  shown: number;
  total: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams.toString();
  const first = useRef(true);
  const [query, setQuery] = useState(initialSearch);
  const [errorsOnly, setErrorsOnly] = useState(initialErrorsOnly);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(searchString);
      if (query.trim()) next.set("q", query.trim());
      else next.delete("q");
      if (errorsOnly) next.set("errors", "1");
      else next.delete("errors");
      next.delete("page");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [errorsOnly, pathname, query, router, searchString]);

  function clear() {
    setQuery("");
    setErrorsOnly(false);
  }

  return (
    <div className="participant-filter-bar">
      <EventParticipantNameInput
        eventId={eventId}
        value={query}
        onChange={setQuery}
      />
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={errorsOnly}
          onChange={(event) => setErrorsOnly(event.target.checked)}
        />
        Ainult vead
      </label>
      {(query || errorsOnly) && (
        <button className="secondary-button" type="button" onClick={clear}>
          Tühjenda filtrid
        </button>
      )}
      <span className="filter-result-count">
        Näitan {shown} kirjet {total}-st
      </span>
    </div>
  );
}
