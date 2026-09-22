"use client";

import { useEffect, useState } from "react";

type ParticipantOption = {
  id: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
  institutionId: string;
  institutionName: string;
};

export function ParticipantPicker({
  eventId,
  multiple,
  maximum,
  initial = [],
  institutionId,
}: {
  eventId: string;
  multiple: boolean;
  maximum: number;
  initial?: ParticipantOption[];
  institutionId?: string;
}) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<ParticipantOption[]>([]);
  const [selected, setSelected] = useState<ParticipantOption[]>(initial);

  useEffect(() => {
    const controller = new AbortController();
    if (query.trim().length < 2) return () => controller.abort();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/events/${eventId}/participants/search?q=${encodeURIComponent(query)}${institutionId ? `&institutionId=${encodeURIComponent(institutionId)}` : ""}`,
          { signal: controller.signal },
        );
        if (response.ok) {
          const body = (await response.json()) as {
            participants: ParticipantOption[];
          };
          setOptions(
            body.participants.filter(
              (option) => !selected.some((item) => item.id === option.id),
            ),
          );
        }
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setOptions([]);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [eventId, institutionId, query, selected]);

  function add(option: ParticipantOption) {
    setSelected((current) =>
      multiple ? [...current, option].slice(0, maximum) : [option],
    );
    setQuery("");
    setOptions([]);
  }

  return (
    <div className="participant-picker">
      <label>
        Otsi osalejat nime või ID järgi
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (event.target.value.trim().length < 2) setOptions([]);
          }}
          placeholder="Vähemalt 2 märki"
          autoComplete="off"
        />
      </label>
      {options.length > 0 ? (
        <div className="search-options">
          {options.map((option) => (
            <button key={option.id} type="button" onClick={() => add(option)}>
              {option.fullName}, {option.externalId}, {option.institutionName}{" "}
              <small>{option.sex}</small>
            </button>
          ))}
        </div>
      ) : null}
      <div className="selected-participants">
        {selected.map((participant, index) => (
          <div key={participant.id}>
            <input name="participantId" type="hidden" value={participant.id} />
            <span>
              {index + 1}. <strong>{participant.fullName}</strong> ·{" "}
              {participant.externalId} · {participant.sex} ·{" "}
              {participant.institutionName}
            </span>
            <button
              type="button"
              onClick={() =>
                setSelected((current) =>
                  current.filter((item) => item.id !== participant.id),
                )
              }
            >
              Eemalda
            </button>
          </div>
        ))}
      </div>
      <p className="form-note">
        Valitud {selected.length}/{multiple ? maximum : 1}
        {multiple ? ". Võistkonnas peab olema vähemalt 2 liiget." : ""}
      </p>
    </div>
  );
}
