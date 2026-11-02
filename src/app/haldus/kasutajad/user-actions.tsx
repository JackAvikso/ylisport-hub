"use client";
import { useActionState, useState } from "react";
import {
  deleteUserAction,
  resetPasswordAction,
  setUserBlockedAction,
  updateUserEmailAction,
} from "./actions";
export function UserActions({
  userId,
  blocked,
  disabled,
  email,
  displayName,
  invitation,
}: {
  userId: string;
  blocked: boolean;
  disabled: boolean;
  email: string | null;
  displayName: string;
  invitation: boolean;
}) {
  const [deleting, setDeleting] = useState(false);
  const [deleteState, remove, removing] = useActionState(deleteUserAction, {});
  const [editing, setEditing] = useState(false);
  const [state, send, pending] = useActionState(resetPasswordAction, {});
  const [editState, save, saving] = useActionState(updateUserEmailAction, {});
  return (
    <div className="user-account-actions">
      <div className="user-account-buttons">
        {!disabled && (
          <form action={setUserBlockedAction}>
            <input name="userId" type="hidden" value={userId} />
            <input name="blocked" type="hidden" value={String(!blocked)} />
            <button className="secondary-button">
              {blocked ? "Aktiveeri" : "Blokeeri"}
            </button>
          </form>
        )}
        <button
          className="secondary-button"
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing(!editing)}
        >
          Muuda nime ja e-posti
        </button>
        <form action={send}>
          <input name="userId" type="hidden" value={userId} />
          <button
            className="secondary-button"
            disabled={pending || blocked || !email}
          >
            {pending
              ? "Saadan…"
              : invitation
                ? "Saada uus kutse"
                : "Saada taastamislink"}
          </button>
        </form>
        {!disabled && (
          <button
            className="secondary-button"
            type="button"
            aria-expanded={deleting}
            onClick={() => setDeleting(!deleting)}
          >
            Kustuta konto
          </button>
        )}
      </div>
      {deleting && (
        <form
          className="user-account-edit-form user-account-delete-form"
          action={remove}
        >
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="displayName" value={displayName} />
          <input type="hidden" name="email" value={email ?? ""} />
          <p className="form-note">
            Kas soovid kustutada konto <strong>{displayName}</strong> (
            {email ?? "E-post lisamata"})? Ligipääsud, seansid ja paroolilingid
            eemaldatakse. Ürituste andmed ning auditilugu säilivad.
          </p>
          <label>
            <input
              type="checkbox"
              name="confirmed"
              required
              disabled={removing}
            />
            Kinnitan selle konto kustutamise
          </label>
          <div className="user-account-buttons">
            <button
              className="secondary-button"
              type="button"
              disabled={removing}
              onClick={() => setDeleting(false)}
            >
              Loobu
            </button>
            <button className="danger-button" disabled={removing}>
              {removing ? "Kustutan…" : "Kustuta konto lõplikult"}
            </button>
          </div>
          {deleteState.error && (
            <p className="form-error" role="alert">
              {deleteState.error}
            </p>
          )}
        </form>
      )}
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="form-success" role="status">
          {state.success}
        </p>
      )}
      {editing && (
        <form className="user-account-edit-form" action={save}>
          <input name="userId" type="hidden" value={userId} />
          <label>
            Nimi
            <input
              name="displayName"
              defaultValue={displayName}
              maxLength={120}
              required
            />
          </label>
          <label>
            E-post (valikuline)
            <input
              name="email"
              type="email"
              defaultValue={email ?? ""}
              maxLength={254}
            />
          </label>
          <p className="form-note">
            E-posti muutmine lõpetab kasutaja senised seansid ja tühistab vanad
            paroolilingid.
          </p>
          <button
            className="secondary-button user-account-save"
            disabled={saving}
          >
            Salvesta
          </button>
          {editState.error && (
            <p className="form-error" role="alert">
              {editState.error}
            </p>
          )}
          {editState.success && (
            <p className="form-success" role="status">
              {editState.success}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
