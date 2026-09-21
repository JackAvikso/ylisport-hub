"use client";

import { useActionState } from "react";
import { createRegistrationAction } from "../actions";
import { ParticipantPicker } from "./participant-picker";

export function RegistrationForm({ eventId, sportId, form, teamMaxSize, role, ownInstitutionId, institutions }: { eventId: string; sportId: string; form: "individual" | "team"; teamMaxSize: number | null; role: "admin" | "entrant" | "representative"; ownInstitutionId: string | null; institutions: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(createRegistrationAction, {});
  return <form action={action} className="form-card registration-form">
    <input name="eventId" type="hidden" value={eventId} /><input name="sportId" type="hidden" value={sportId} />
    {role === "representative" ? <input name="representedInstitutionId" type="hidden" value={ownInstitutionId ?? ""} /> : <label>Esindatav kõrgkool *<select name="representedInstitutionId" required defaultValue=""><option value="" disabled>Vali kõrgkool</option>{institutions.map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}</select></label>}
    {form === "team" ? <label>Võistkonna nimi *<input name="teamName" required maxLength={240} /></label> : null}
    <ParticipantPicker eventId={eventId} multiple={form === "team"} maximum={form === "team" ? (teamMaxSize ?? 10) : 1} />
    {state.needsLimitConfirmation ? <label className="toggle-row warning-toggle"><input name="confirmOverLimit" type="checkbox" />Kinnitan teadliku registreerimislimiidi ületamise</label> : null}
    {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}{state.success ? <p className="form-success" role="status">{state.success}</p> : null}
    <div className="form-actions"><button className="primary-button" disabled={pending} type="submit">{pending ? "Salvestan…" : form === "team" ? "Lisa võistkond" : "Lisa osaleja"}</button></div>
  </form>;
}

