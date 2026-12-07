"use client";

import { useRef, useState } from "react";

const weekdays = ["E", "T", "K", "N", "R", "L", "P"];
const monthLabel = new Intl.DateTimeFormat("et-EE", {
  month: "long",
  year: "numeric",
});

function dateValue(year: number, month: number, day: number) {
  return [
    String(year).padStart(4, "0"),
    String(month + 1).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

export function EstonianCalendar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const today = new Date();
  const [month, setMonth] = useState(() =>
    value ? new Date(value + "T12:00") : today,
  );
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const year = month.getFullYear();
  const index = month.getMonth();
  const empty = (new Date(year, index, 1).getDay() + 6) % 7;
  const count = new Date(year, index + 1, 0).getDate();

  return (
    <span
      className="estonian-calendar"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="estonian-calendar-trigger"
        aria-expanded={open}
        aria-label={
          value
            ? "Kuupäev " + value.split("-").reverse().join(".")
            : "Vali kuupäev"
        }
        onClick={() => setOpen(!open)}
      >
        {value ? value.split("-").reverse().join(".") : "pp.kk.aaaa"}
      </button>
      {open && (
        <span className="estonian-calendar-panel">
          <span className="estonian-calendar-heading">
            <button
              type="button"
              aria-label="Eelmine kuu"
              onClick={() => setMonth(new Date(year, index - 1, 1))}
            >
              ‹
            </button>
            <strong aria-live="polite">{monthLabel.format(month)}</strong>
            <button
              type="button"
              aria-label="Järgmine kuu"
              onClick={() => setMonth(new Date(year, index + 1, 1))}
            >
              ›
            </button>
          </span>
          <span className="estonian-calendar-days">
            {weekdays.map((day) => (
              <span key={day}>{day}</span>
            ))}
            {Array.from({ length: empty }, (_, i) => (
              <span key={"empty-" + i} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const day = i + 1;
              const iso = dateValue(year, index, day);
              return (
                <button
                  type="button"
                  aria-pressed={iso === value}
                  aria-label={iso.split("-").reverse().join(".")}
                  key={iso}
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                    trigger.current?.focus();
                  }}
                >
                  {day}
                </button>
              );
            })}
          </span>
        </span>
      )}
    </span>
  );
}
