"use client";

import { useActionState, useState } from "react";
import { resetPasswordAction, setUserBlockedAction } from "./actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

export function UserActions({
  userId,
  blocked,
  disabled,
}: {
  userId: string;
  blocked: boolean;
  disabled: boolean;
}) {
  const [resetOpen, setResetOpen] = useState(false);
  const [state, resetAction, pending] = useActionState(resetPasswordAction, {});
  const onResetSubmit = usePersistentFormSubmit(resetAction);

  if (disabled) return <span className="muted-text">Praegune kasutaja</span>;

  return (
    <div className="row-actions">
      <form action={setUserBlockedAction}>
        <input name="userId" type="hidden" value={userId} />
        <input name="blocked" type="hidden" value={String(!blocked)} />
        <button className="link-button" type="submit">
          {blocked ? "Aktiveeri" : "Blokeeri"}
        </button>
      </form>
      <button
        className="link-button"
        type="button"
        onClick={() => setResetOpen((value) => !value)}
      >
        Lähtesta parool
      </button>
      {resetOpen ? (
        <form
          action={resetAction}
          onSubmit={onResetSubmit}
          className="password-reset-form"
        >
          <input name="userId" type="hidden" value={userId} />
          <input
            name="temporaryPassword"
            type="password"
            minLength={12}
            placeholder="Uus ajutine parool"
            required
          />
          <button className="secondary-button" disabled={pending} type="submit">
            Salvesta
          </button>
          {state.error ? (
            <small className="error-text">{state.error}</small>
          ) : null}
          {state.success ? (
            <small className="success-text">{state.success}</small>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
