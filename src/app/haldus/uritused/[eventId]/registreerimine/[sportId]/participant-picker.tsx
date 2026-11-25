"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { canSearchParticipant } from "@/participants/search";

export type ParticipantOption = {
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
  minimum = 2,
  initial = [],
  institutionId,
  footerAction,
  value,
  onSelectionChange,
  disabled = false,
  compact = false,
}: {
  eventId: string;
  multiple: boolean;
  maximum: number;
  minimum?: number;
  initial?: ParticipantOption[];
  institutionId?: string;
  footerAction?: ReactNode;
  value?: ParticipantOption[];
  onSelectionChange?: (selected: ParticipantOption[]) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<ParticipantOption[]>([]);
  const [localSelected, setLocalSelected] =
    useState<ParticipantOption[]>(initial);
  const selected = value ?? localSelected;

  function updateSelection(next: ParticipantOption[]) {
    if (onSelectionChange) onSelectionChange(next);
    else setLocalSelected(next);
  }

  useEffect(() => {
    const controller = new AbortController();
    if (!canSearchParticipant(query)) return () => controller.abort();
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
    updateSelection(
      multiple ? [...selected, option].slice(0, maximum) : [option],
    );
    setQuery("");
    setOptions([]);
  }

  return (
    <div className="participant-picker">
      <label>
        Lisa osaleja
        <input
          disabled={disabled}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (!canSearchParticipant(event.target.value)) setOptions([]);
          }}
          placeholder="Nimi (vähemalt 2 tähte) või ID"
          autoComplete="off"
        />
      </label>
      {options.length > 0 ? (
        <div className="search-options">
          {options.map((option) => (
            <button
              disabled={disabled}
              key={option.id}
              type="button"
              onClick={() => add(option)}
            >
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
              className="remove-button"
              disabled={disabled}
              type="button"
              onClick={() =>
                updateSelection(
                  selected.filter((item) => item.id !== participant.id),
                )
              }
            >
              Eemalda
            </button>
          </div>
        ))}
      </div>
      <div
        className={
          footerAction
            ? "participant-picker-footer with-action"
            : "participant-picker-footer"
        }
      >
        {!compact ? (
          <p className="form-note">
            Valitud {selected.length}/{multiple ? maximum : 1}
            {multiple
              ? `. Võistkonnas peab olema vähemalt ${minimum} liiget.`
              : ""}
          </p>
        ) : null}
        {footerAction}
      </div>
    </div>
  );
}
