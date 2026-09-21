"use client";

import { useActionState } from "react";
import { createUserAction } from "./actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form action={action} onSubmit={onSubmit} className="inline-form">
      <label>
        Kasutajanimi
        <input name="username" autoComplete="off" required />
      </label>
      <label>
        Ajutine parool
        <input
          name="temporaryPassword"
          type="password"
          minLength={12}
          autoComplete="new-password"
          required
        />
      </label>
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Loon…" : "Loo kasutaja"}
      </button>
      {state.error ? (
        <p className="form-error span-all" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success span-all" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
