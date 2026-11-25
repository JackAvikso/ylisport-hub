"use client";

import { useActionState } from "react";
import { createLodgingCatalogAction } from "./actions";

export function CreateLodgingCatalogForm() {
  const [state, action, pending] = useActionState(
    createLodgingCatalogAction,
    {},
  );
  return (
    <form action={action} className="inline-form">
      <label>
        Uue alusnimekirja nimi
        <input
          name="name"
          required
          maxLength={160}
          placeholder="Näiteks teine majutuskoht"
        />
      </label>
      <button className="primary-button" type="submit" disabled={pending}>
        {pending ? "Loon…" : "Loo alusnimekiri"}
      </button>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
