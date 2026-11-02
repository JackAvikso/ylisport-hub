import type { KeyboardEvent } from "react";

export function preventNumberExponent(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === "e" || event.key === "E") event.preventDefault();
}
