"use client";

import { AppSelect } from "@/components/app-select";
import { useActionState, useState } from "react";
import { assignEventUserAction } from "./actions";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

type Option = { id: string; label: string };

export function AssignUserForm({
  eventId,
  users,
  institutions,
  initialInstitutionId,
}: {
  eventId: string;
  users: Option[];
  institutions: Option[];
  initialInstitutionId?: string;
}) {
  const [role, setRole] = useState(
    initialInstitutionId ? "representative" : "entrant",
  );
  const [state, action, pending] = useActionState(assignEventUserAction, {});
  const onSubmit = usePersistentFormSubmit(action);

  return (
    <form action={action} onSubmit={onSubmit} className="inline-form role-form">
      <input name="eventId" type="hidden" value={eventId} />
      <label>
        Kasutaja
        <AppSelect name="userId" required>
          <option value="">Vali kasutaja</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.label}
            </option>
          ))}
        </AppSelect>
      </label>
      <label>
        Roll
        <AppSelect
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
          <option value="admin">Administraator</option>
          <option value="entrant">Sisestaja</option>
          <option value="awarder">Autasustaja</option>
          <option value="director">Direktor (ainult vaatamine)</option>
          <option value="representative">Kõrgkooli esindaja</option>
        </AppSelect>
      </label>
      {role === "representative" ? (
        <label>
          Kõrgkool
          <AppSelect
            name="institutionId"
            required
            defaultValue={initialInstitutionId ?? ""}
          >
            <option value="">Vali kõrgkool</option>
            {institutions.map((institution) => (
              <option key={institution.id} value={institution.id}>
                {institution.label}
              </option>
            ))}
          </AppSelect>
        </label>
      ) : null}
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Määra roll"}
      </button>
      {role === "representative" && institutions.length === 0 ? (
        <p className="form-error span-all">
          Esindaja määramiseks lisa esmalt üritusele kõrgkool.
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
