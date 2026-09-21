"use client";

import { useActionState, useState } from "react";
import { assignEventUserAction } from "./actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

type Option = { id: string; label: string };

export function AssignUserForm({
  eventId,
  users,
  institutions,
}: {
  eventId: string;
  users: Option[];
  institutions: Option[];
}) {
  const [role, setRole] = useState("entrant");
  const [state, action, pending] = useActionState(assignEventUserAction, {});
  const onSubmit = usePersistentFormSubmit(action);

  return (
    <form action={action} onSubmit={onSubmit} className="inline-form role-form">
      <input name="eventId" type="hidden" value={eventId} />
      <label>
        Kasutaja
        <select name="userId" required>
          <option value="">Vali kasutaja</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Roll
        <select
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
          <option value="admin">Administraator</option>
          <option value="entrant">Sisestaja</option>
          <option value="representative">Kõrgkooli esindaja</option>
        </select>
      </label>
      {role === "representative" ? (
        <label>
          Kõrgkool
          <select name="institutionId" required>
            <option value="">Vali kõrgkool</option>
            {institutions.map((institution) => (
              <option key={institution.id} value={institution.id}>
                {institution.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Määra roll"}
      </button>
      {role === "representative" && institutions.length === 0 ? (
        <p className="form-error span-all">
          Esindaja saab määrata pärast osalejate importi, kui kõrgkoolide loend
          on tekkinud.
        </p>
      ) : null}
      {state.error ? (
        <p className="form-error span-all" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success span-all" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
