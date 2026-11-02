"use client";
import { useActionState } from "react";
import Link from "next/link";
import { completePasswordAction } from "./actions";
export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(completePasswordAction, {});
  if (state.success)
    return (
      <>
        <p className="login-help" role="status">
          {state.success}
        </p>
        <Link className="login-secondary" href="/login">
          Logi sisse
        </Link>
      </>
    );
  return (
    <form action={action} className="login-form">
      <input name="token" type="hidden" value={token} />
      <label htmlFor="reset-password">Uus parool</label>
      <input
        id="reset-password"
        name="password"
        type="password"
        minLength={12}
        maxLength={256}
        autoComplete="new-password"
        required
      />
      <label htmlFor="reset-confirm">Korda parooli</label>
      <input
        id="reset-confirm"
        name="confirmation"
        type="password"
        minLength={12}
        maxLength={256}
        autoComplete="new-password"
        required
      />
      {state.error && (
        <p role="alert" className="login-error">
          {state.error}
        </p>
      )}
      <button className="login-submit" disabled={pending}>
        {pending ? "Salvestan…" : "Määra parool"}
      </button>
      <Link href="/unustasin-parooli" className="login-secondary">
        Telli uus taastamislink
      </Link>
    </form>
  );
}
