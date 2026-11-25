"use client";

import { TeamSchoolChoice } from "@/components/team-school-choice";
import { useActionState, useEffect, useRef, useState } from "react";
import { createRegistrationAction, updateRegistrationAction } from "../actions";
import {
  ParticipantPicker,
  type ParticipantOption,
} from "./participant-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

type InitialEntry = {
  id: string;
  updatedAt: string;
  teamName: string | null;
  representedInstitutionId: string | null;
  members: Array<{
    id: string;
    externalId: string;
    fullName: string;
    sex: "M" | "N";
    institutionId: string;
    institutionName: string;
  }>;
};

export function RegistrationForm({
  eventId,
  sportId,
  form,
  teamMaxSize,
  teamMinSize,
  teamMinWomen,
  allowMixedInstitutions,
  role,
  ownInstitutionId,
  institutions,
  initialEntry,
  deadlineIso,
}: {
  eventId: string;
  sportId: string;
  form: "individual" | "team";
  teamMaxSize: number | null;
  teamMinSize: number | null;
  teamMinWomen: number | null;
  allowMixedInstitutions: boolean;
  role: "admin" | "entrant" | "representative" | "awarder" | "director";
  ownInstitutionId: string | null;
  institutions: Array<{ id: string; name: string }>;
  initialEntry?: InitialEntry;
  deadlineIso: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pickerVersion, setPickerVersion] = useState(0);
  const [members, setMembers] = useState<ParticipantOption[]>(
    initialEntry?.members ?? [],
  );
  const [chosenSchool, setChosenSchool] = useState(
    initialEntry?.representedInstitutionId ?? "",
  );
  const [state, action, pending] = useActionState(
    async (
      previous: import("../actions").RegistrationActionState,
      data: FormData,
    ) => {
      const next = await (
        initialEntry ? updateRegistrationAction : createRegistrationAction
      )(previous, data);
      if (next.success && !initialEntry) {
        setMembers([]);
        setChosenSchool("");
        setPickerVersion((value) => value + 1);
        formRef.current?.reset();
      }
      return next;
    },
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (role !== "representative") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [role]);
  const remainingMs = new Date(deadlineIso).getTime() - now;
  const deadlinePassed = role === "representative" && remainingMs <= 0;
  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={onSubmit}
      className="form-card registration-form"
    >
      <fieldset disabled={pending || deadlinePassed}>
        <input name="eventId" type="hidden" value={eventId} />
        <input name="sportId" type="hidden" value={sportId} />
        {initialEntry ? (
          <>
            <input name="entryId" type="hidden" value={initialEntry.id} />
            <input
              name="expectedUpdatedAt"
              type="hidden"
              value={initialEntry.updatedAt}
            />
          </>
        ) : null}
        <TeamSchoolChoice
          members={members}
          chosen={chosenSchool}
          onChange={setChosenSchool}
          schools={institutions}
          allowMixed={allowMixedInstitutions}
          fixedSchool={
            role === "representative"
              ? (ownInstitutionId ?? undefined)
              : undefined
          }
        />
        {form === "team" ? (
          <label>
            Võistkonna nimi *
            <input
              name="teamName"
              required
              maxLength={240}
              defaultValue={initialEntry?.teamName ?? ""}
            />
          </label>
        ) : null}
        {state.needsLimitConfirmation ? (
          <label className="toggle-row warning-toggle">
            <input name="confirmOverLimit" type="checkbox" />
            Kinnitan teadliku registreerimislimiidi ületamise
          </label>
        ) : null}
        {form === "team" && !!teamMinWomen ? (
          <p>Võistkonnas peab olema vähemalt {teamMinWomen} naisosalejat.</p>
        ) : null}
        <ParticipantPicker
          key={pickerVersion}
          value={members}
          onSelectionChange={setMembers}

          eventId={eventId}
          multiple={form === "team"}
          maximum={form === "team" ? (teamMaxSize ?? 50) : 1}
          minimum={teamMinSize ?? 2}
          initial={initialEntry?.members}
          footerAction={
            <button
              className="primary-button"
              disabled={pending || deadlinePassed}
              type="submit"
            >
              {pending
                ? "Salvestan…"
                : initialEntry
                  ? "Salvesta muudatused"
                  : form === "team"
                    ? "Lisa võistkond"
                    : "Lisa osaleja"}
            </button>
          }
        />
      </fieldset>
      {role === "representative" &&
      remainingMs > 0 &&
      remainingMs <= 30 * 60_000 ? (
        <p className="deadline-warning">
          Registreerimine sulgub {Math.ceil(remainingMs / 60_000)} minuti
          pärast.
        </p>
      ) : null}
      {deadlinePassed ? (
        <p className="form-error" role="alert">
          Registreerimistähtaeg on möödunud. Salvestamata muudatusi ei
          rakendata.
        </p>
      ) : null}
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.warning ? (
        <p className="row-warning" role="status">
          {state.warning}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
