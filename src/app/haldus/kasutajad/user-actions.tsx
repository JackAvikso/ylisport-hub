"use client";
import { useActionState, useState } from "react";
import {
  deleteUserAction,
  setUserPasswordAction,
  setUserBlockedAction,
  updateUserAction,
} from "./actions";
export function UserActions({
  userId,
  blocked,
  disabled,
  displayName,
}: {
  userId: string;
  blocked: boolean;
  disabled: boolean;
  displayName: string;
}) {
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [deleteState, remove, removing] = useActionState(deleteUserAction, {});
  const [editState, save, saving] = useActionState(updateUserAction, {});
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
          Muuda nime
        </button>
        <button
          className="secondary-button"
          type="button"
          aria-expanded={changingPassword}
          onClick={() => setChangingPassword(!changingPassword)}
        >
          Muuda parooli
        </button>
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
      {changingPassword && (
        <AdminPasswordForm userId={userId} ownAccount={disabled} />
      )}
      {deleting && (
        <form
          className="user-account-edit-form user-account-delete-form"
          action={remove}
        >
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="displayName" value={displayName} />
          <p className="form-note">
            Kas soovid kustutada konto <strong>{displayName}</strong>?
            Ligipääsud ja seansid eemaldatakse. Ürituste andmed ning auditilugu
            säilivad.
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
          <button
            className="secondary-button user-account-save"
            disabled={saving}
          >
            {saving ? "Salvestan…" : "Salvesta"}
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
function AdminPasswordForm({
  userId,
  ownAccount,
}: {
  userId: string;
  ownAccount: boolean;
}) {
  const [state, action, pending] = useActionState(setUserPasswordAction, {});
  return (
    <form className="user-account-edit-form" action={action}>
      <input name="userId" type="hidden" value={userId} />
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
      <p className="form-note">
        {ownAccount
          ? "Sinu teised seansid lõpetatakse."
          : "Anna uus ajutine parool kasutajale turvaliselt üle. Kasutaja senised seansid lõpetatakse ja järgmisel sisselogimisel peab ta parooli vahetama. Blokeeritud konto jääb blokeerituks."}
      </p>
      <button className="secondary-button user-account-save" disabled={pending}>
        {pending ? "Salvestan…" : "Määra uus parool"}
      </button>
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
    </form>
  );
}
