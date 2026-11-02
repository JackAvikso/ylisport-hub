"use client";
import { useActionState } from "react";
import { createUserAction } from "./actions";
export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, {});
  return (
    <form action={action} className="inline-form">
      <label>
        Kasutajanimi
        <input
          name="username"
          required
          minLength={2}
          maxLength={80}
          autoComplete="off"
        />
      </label>
      <label>
        Nimi
        <input
          name="displayName"
          required
          maxLength={120}
          autoComplete="name"
        />
      </label>
      <button className="primary-button" disabled={pending}>
        {pending ? "Loon…" : "Loo kasutaja"}
      </button>
      {state.error && (
        <p className="form-error span-all" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="form-success span-all" role="status">
          {state.success}
        </p>
      )}
      {state.initialPassword && (
        <div className="span-all" role="status">
          <strong>Ühekordne algparool:</strong>{" "}
          <code>{state.initialPassword}</code>
          <p>
            See parool kuvatakse ainult praegu. Jaga seda kasutajaga
            turvaliselt.
          </p>
        </div>
      )}
    </form>
  );
}
