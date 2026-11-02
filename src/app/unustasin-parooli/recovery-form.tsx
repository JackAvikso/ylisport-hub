"use client";
import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordAction } from "./actions";
export function RecoveryForm() {
  const [state, action, pending] = useActionState(requestPasswordAction, {});
  return (
    <form action={action} className="login-form">
      <label htmlFor="recovery-email">E-post</label>
      <input
        id="recovery-email"
        type="email"
        name="email"
        autoComplete="email"
        maxLength={254}
        required
      />
      {state.error && (
        <p className="login-error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="login-help" role="status">
          {state.success}
        </p>
      )}
      <button className="login-submit" disabled={pending}>
        {pending ? "Saadan…" : "Saada taastamislink"}
      </button>
      <Link href="/login" className="login-secondary">
        Tagasi sisselogimise juurde
      </Link>
    </form>
  );
}
