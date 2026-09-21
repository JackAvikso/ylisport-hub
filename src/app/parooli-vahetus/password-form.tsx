"use client";

import { useActionState } from "react";
import { changePasswordAction } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, {});
  return (
    <form action={action} className="auth-form">
      <label>
        Uus parool
        <input
          name="password"
          type="password"
          minLength={12}
          autoComplete="new-password"
          required
        />
      </label>
      <label>
        Uus parool uuesti
        <input
          name="confirmation"
          type="password"
          minLength={12}
          autoComplete="new-password"
          required
        />
      </label>
      <p className="form-hint">Kasuta vähemalt 12 märki.</p>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Muuda parool"}
      </button>
    </form>
  );
}
