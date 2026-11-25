"use client";

import { useActionState } from "react";
import { changePasswordAction } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, {});
  return (
    <form action={action} className="login-form">
      <label>
        Uus parool
        <input
          name="password"
          type="password"
          minLength={12}
          maxLength={256}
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
          maxLength={256}
          autoComplete="new-password"
          required
        />
      </label>
      <p className="login-help">Kasuta vähemalt 12 märki.</p>
      {state.error ? (
        <p className="login-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="login-submit" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Muuda parool"}
      </button>
    </form>
  );
}
