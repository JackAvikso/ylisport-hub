"use client";

import { AppSelect } from "@/components/app-select";
import { useActionState, useState } from "react";
import { ParticipantPicker } from "../../registreerimine/[sportId]/participant-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { addResultParticipantAction } from "../actions";

export function ManualParticipantForm({
  eventId,
  sportId,
  form,
  teamMinSize,
  teamMaxSize,
  institutions,
}: {
  eventId: string;
  sportId: string;
  form: "individual" | "team";
  teamMinSize: number | null;
  teamMaxSize: number | null;
  institutions: Array<{ id: string; name: string }>;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    addResultParticipantAction,
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <>
      <button
        className="secondary-button"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        {open
          ? "Sulge lisamine"
          : form === "team"
            ? "Lisa võistkond käsitsi"
            : "Lisa osaleja käsitsi"}
      </button>
      {open ? (
        <form
          action={action}
          onSubmit={onSubmit}
          className="form-card registration-form"
        >
          <fieldset disabled={pending}>
            <input name="eventId" type="hidden" value={eventId} />
            <input name="sportId" type="hidden" value={sportId} />
            {form === "team" ? (
              <>
                <label>
                  Esindatav kõrgkool *
                  <AppSelect
                    name="representedInstitutionId"
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Vali kõrgkool
                    </option>
                    {institutions.map((institution) => (
                      <option key={institution.id} value={institution.id}>
                        {institution.name}
                      </option>
                    ))}
                  </AppSelect>
                </label>
                <label>
                  Võistkonna nimi *
                  <input name="teamName" required maxLength={240} />
                </label>
              </>
            ) : null}
            <ParticipantPicker
              eventId={eventId}
              multiple={form === "team"}
              maximum={form === "team" ? (teamMaxSize ?? 50) : 1}
              minimum={teamMinSize ?? 2}
              footerAction={
                <button
                  className="primary-button"
                  type="submit"
                  disabled={pending}
                >
                  {pending
                    ? "Lisan…"
                    : form === "team"
                      ? "Lisa võistkond"
                      : "Lisa osaleja"}
                </button>
              }
            />
          </fieldset>
          {state.error ? (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          ) : null}
          {state.success ? (
            <p className="form-success" role="status">
              {state.success}
            </p>
          ) : null}
        </form>
      ) : null}
    </>
  );
}
