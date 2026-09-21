"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});

  return (
    <form action={action} className="auth-form">
      <label>
        Kasutajanimi
        <input name="username" autoComplete="username" required />
      </label>
      <label>
        Parool
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Sisenen…" : "Logi sisse"}
      </button>
    </form>
  );
}
