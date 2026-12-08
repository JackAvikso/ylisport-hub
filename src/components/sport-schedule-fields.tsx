"use client";

import { useState } from "react";
import { EstonianDateTimeInput } from "./estonian-date-time-input";

export function SportScheduleFields({
  startsAt = "",
  endsAt,
  min,
  max,
  required = false,
}: {
  startsAt?: string;
  endsAt?: string;
  min?: string;
  max?: string;
  required?: boolean;
}) {
  const [start, setStart] = useState({
    date: startsAt.slice(0, 10),
    value: startsAt,
  });

  return (
    <fieldset
      className="sport-schedule-fields span-two"
      aria-label="Spordiala toimumisaeg"
    >
      <label>
        Algus
        <EstonianDateTimeInput
          name="startsAt"
          defaultValue={startsAt}
          min={min}
          max={max}
          required
          onValueChange={(date, value) => setStart({ date, value })}
        />
      </label>
      <label>
        Lõpp
        <EstonianDateTimeInput
          name="endsAt"
          defaultValue={endsAt}
          dateFallback={start.date}
          min={start.value || start.date || min}
          max={max}
          rangeMessage="Lõpp peab olema algusega sama või hilisem ja jääma ürituse toimumisaja sisse."
          required={required}
        />
      </label>
    </fieldset>
  );
}
