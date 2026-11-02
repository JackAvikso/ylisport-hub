"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="login-form">
      <label htmlFor="login-username">Kasutajanimi või e-post</label>
      <input
        autoComplete="username"
        id="login-username"
        name="username"
        placeholder="Sinu kasutajanimi või e-post"
        required
      />

      <label htmlFor="login-password">Parool</label>
      <div className="login-password-wrap">
        <input
          autoComplete="current-password"
          id="login-password"
          name="password"
          placeholder="Sinu parool"
          required
          type={showPassword ? "text" : "password"}
        />
        <button
          aria-label={showPassword ? "Peida parool" : "Näita parooli"}
          aria-pressed={showPassword}
          className="login-password-toggle"
          onClick={() => setShowPassword((visible) => !visible)}
          type="button"
        >
          {showPassword ? (
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
              <path d="M9.9 5.3A10.9 10.9 0 0112 5c5.1 0 8.6 4.2 9.5 7-.3 1-1 2.2-2 3.3M6.2 6.2C4.2 7.5 2.9 9.7 2.5 12c.9 2.8 4.4 7 9.5 7 1.6 0 3-.4 4.3-1.1" />
            </svg>
          ) : (
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="M2.5 12c.9-2.8 4.4-7 9.5-7s8.6 4.2 9.5 7c-.9 2.8-4.4 7-9.5 7s-8.6-4.2-9.5-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
      {state.error ? (
        <p className="login-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="login-submit" disabled={pending} type="submit">
        <span>{pending ? "Sisenen…" : "Asju ajama"}</span>
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path d="M4 12h16m-6-6 6 6-6 6" />
        </svg>
      </button>
      <Link href="/unustasin-parooli" className="login-secondary">
        Unustasid parooli?
      </Link>
    </form>
  );
}
