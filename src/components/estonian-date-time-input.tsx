"use client";

import { EstonianTimeInput } from "./estonian-time-input";
import { useEffect, useMemo, useRef, useState } from "react";

function splitInitial(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  return match
    ? {
        date: `${match[1]}-${match[2]}-${match[3]}`,
        time: `${match[4]}:${match[5]}`,
      }
    : { date: "", time: "" };
}

function toLocalValue(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return "";
  return `${date}T${time}`;
}

export function EstonianDateTimeInput({
  name,
  defaultValue = "",
  required = false,
  min,
  max,
  dateFallback = "",
  onValueChange,
  rangeMessage = "Kuupäev ja kellaaeg jäävad lubatud vahemikust välja.",
}: {
  name: string;
  defaultValue?: string;
  required?: boolean;
  min?: string;
  max?: string;
  dateFallback?: string;
  onValueChange?: (date: string, value: string) => void;
  rangeMessage?: string;
}) {
  const initial = useMemo(() => splitInitial(defaultValue), [defaultValue]);
  const [selectedDate, setSelectedDate] = useState(initial.date);
  const date = selectedDate || dateFallback;
  const [time, setTime] = useState(initial.time);
  const value = toLocalValue(date, time);
  const timeRef = useRef<HTMLInputElement>(null);
  const rangeError =
    value && ((min && value < min) || (max && value > max)) ? rangeMessage : "";
  useEffect(() => {
    timeRef.current?.setCustomValidity(rangeError);
  }, [rangeError]);

  function changeDate(next: string) {
    setSelectedDate(next);
    onValueChange?.(next, toLocalValue(next, time));
  }

  return (
    <span className="estonian-date-time">
      <input name={name} type="hidden" value={value} />
      <input
        aria-label="Kuupäev"
        lang="et-EE"
        type="date"
        min={min?.slice(0, 10)}
        max={max?.slice(0, 10)}
        required={required}
        value={date}
        onChange={(event) => changeDate(event.target.value)}
        onClick={(event) => event.currentTarget.showPicker?.()}
      />
      <EstonianTimeInput
        ref={timeRef}
        required={required}
        value={time}
        onValueChange={(next) => {
          setTime(next);
          onValueChange?.(date, toLocalValue(date, next));
        }}
      />
    </span>
  );
}
