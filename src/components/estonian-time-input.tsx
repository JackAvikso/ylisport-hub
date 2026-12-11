"use client";

import { useState, type Ref } from "react";

function formatTimeInput(input: string, previous: string) {
  if (previous.endsWith(":") && input === previous.slice(0, -1)) {
    return input.slice(0, -1);
  }
  const digits = input.replace(/\D/g, "").slice(0, 4);
  return digits.length >= 2
    ? `${digits.slice(0, 2)}:${digits.slice(2)}`
    : digits;
}

export function EstonianTimeInput({
  name,
  value,
  defaultValue = "",
  required,
  ref,
  onValueChange,
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  required?: boolean;
  ref?: Ref<HTMLInputElement>;
  onValueChange?: (value: string) => void;
}) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const time = value ?? uncontrolledValue;

  return (
    <input
      aria-label="Kellaaeg (24 tunni formaat)"
      ref={ref}
      name={name}
      inputMode="numeric"
      maxLength={5}
      pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"
      placeholder="hh:mm"
      required={required}
      title="24 tunni formaat, näiteks 13:30"
      type="text"
      value={time}
      onChange={(event) => {
        const next = formatTimeInput(event.target.value, time);
        if (value === undefined) setUncontrolledValue(next);
        onValueChange?.(next);
      }}
    />
  );
}
