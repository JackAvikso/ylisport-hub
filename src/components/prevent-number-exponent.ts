import type { KeyboardEvent } from "react";

export function preventNumberExponent(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === "e" || event.key === "E") event.preventDefault();
}

export function preventResultNumberStepping(
  event: KeyboardEvent<HTMLInputElement>,
) {
  preventNumberExponent(event);
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
  }
}
