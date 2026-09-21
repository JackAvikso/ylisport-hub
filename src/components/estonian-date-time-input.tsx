"use client";

import { useMemo, useState } from "react";

function splitInitial(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  return match
    ? {
        date: `${match[3]}.${match[2]}.${match[1]}`,
        time: `${match[4]}:${match[5]}`,
      }
    : { date: "", time: "" };
}

function toLocalValue(date: string, time: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(date.trim());
  if (!match || !/^\d{2}:\d{2}$/.test(time)) return "";
  return `${match[3]}-${match[2]}-${match[1]}T${time}`;
}

export function EstonianDateTimeInput({
  name,
  defaultValue = "",
  required = false,
}: {
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const initial = useMemo(() => splitInitial(defaultValue), [defaultValue]);
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const value = toLocalValue(date, time);

  return (
    <span className="estonian-date-time">
      <input name={name} type="hidden" value={value} />
      <input
        aria-label="Kuupäev"
        inputMode="numeric"
        placeholder="pp.kk.aaaa"
        pattern="\d{2}\.\d{2}\.\d{4}"
        required={required}
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <input
        aria-label="Kellaaeg"
        type="time"
        step="60"
        required={required}
        value={time}
        onChange={(event) => setTime(event.target.value)}
      />
    </span>
  );
}
