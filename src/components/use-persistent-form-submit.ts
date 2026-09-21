"use client";

import { startTransition, useCallback, type FormEvent } from "react";

export function usePersistentFormSubmit(action: (payload: FormData) => void) {
  return useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => action(data));
    },
    [action],
  );
}
