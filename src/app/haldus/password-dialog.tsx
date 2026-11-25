"use client";

import { useActionState, useId, useRef, useState } from "react";
import { changeOwnPasswordAction } from "./password-actions";

export function PasswordDialog({ username }: { username: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opening, setOpening] = useState(0);
  const titleId = useId();
  return (
    <>
      <button
        className="sidebar-account-name"
        type="button"
        aria-haspopup="dialog"
        title="Muuda parooli"
        onClick={() => {
          setOpening((value) => value + 1);
          dialog.current?.showModal();
        }}
      >
        {username}
      </button>
      <dialog
        className="app-confirm-dialog account-password-dialog"
        aria-labelledby={titleId}
        ref={dialog}
      >
        <h2 id={titleId}>Muuda parooli</h2>
        <OwnPasswordForm key={opening} close={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}

function OwnPasswordForm({ close }: { close: () => void }) {
  const [state, action, pending] = useActionState(changeOwnPasswordAction, {});
  return state.success ? (
    <>
      <p role="status">
        Parool on muudetud. Teised sisselogitud seansid on lõpetatud.
      </p>
      <button className="primary-button" type="button" onClick={close}>
        Sulge
      </button>
    </>
  ) : (
    <form action={action}>
      <label>
        Praegune parool
        <input
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <label>
        Uus parool
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={256}
          required
        />
      </label>
      <label>
        Uus parool uuesti
        <input
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={256}
          required
        />
      </label>
      <p>Kasuta vähemalt 12 märki.</p>
      {state.error ? <p role="alert">{state.error}</p> : null}
      <div className="event-delete-dialog-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={close}
          disabled={pending}
        >
          Loobu
        </button>
        <button className="primary-button" type="submit" disabled={pending}>
          {pending ? "Salvestan…" : "Muuda parool"}
        </button>
      </div>
    </form>
  );
}
