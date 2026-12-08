"use client";

import { preventResultNumberStepping } from "@/components/prevent-number-exponent";
import { TimeFields } from "./result-row";
import { TeamSchoolChoice } from "@/components/team-school-choice";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  ParticipantPicker,
  type ParticipantOption,
} from "../../registreerimine/[sportId]/participant-picker";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { addResultParticipantAction, type ResultActionState } from "../actions";

export function ManualParticipantForm({
  eventId,
  sportId,
  form,
  teamMinSize,
  teamMinWomen,
  allowMixedInstitutions,
  teamMaxSize,
  institutions,
  resultType,
  distanceUnit,
  pointsSegmentsCount,
  timeHasSeparateStart,
  initialEntry,
}: {
  resultType:
    | "points"
    | "manual_place"
    | "time"
    | "points_and_time"
    | "non_stop"
    | "combined_stages";
  distanceUnit?: string | null;
  pointsSegmentsCount: number | null;
  timeHasSeparateStart: boolean;
  initialEntry?: {
    id: string;
    name: string;
    institutionId: string;
    members: ParticipantOption[];
  };
  eventId: string;
  sportId: string;
  form: "individual" | "team";
  teamMinSize: number | null;
  teamMinWomen: number | null;
  allowMixedInstitutions: boolean;
  teamMaxSize: number | null;
  institutions: Array<{ id: string; name: string }>;
}) {
  const [members, setMembers] = useState<ParticipantOption[]>(
    initialEntry?.members ?? [],
  );
  const [chosenSchool, setChosenSchool] = useState(
    initialEntry?.institutionId ?? "",
  );
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [lastAdded, setLastAdded] = useState("");
  const [state, action, pending] = useActionState(
    async (previous: ResultActionState, data: FormData) => {
      const addedName =
        form === "team"
          ? String(data.get("teamName") ?? "")
          : members.map((member) => member.fullName).join(", ");
      const next = await addResultParticipantAction(previous, data);
      if (next.success) {
        setLastAdded(`${addedName} ${initialEntry ? "uuendatud" : "lisatud"}.`);
        if (!initialEntry) {
          setMembers([]);
          setChosenSchool("");
          formRef.current?.reset();
          panelRef.current
            ?.querySelector<HTMLInputElement>(
              ".participant-picker input:not([type=hidden])",
            )
            ?.focus();
        }
      }
      return next;
    },
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (pending) return;
      const target = event.target;
      if (
        target instanceof Node &&
        !panelRef.current?.contains(target) &&
        !(target instanceof Element && target.closest(".form-dropdown-options"))
      )
        setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, pending]);
  return (
    <div className="manual-participant-panel" ref={panelRef}>
      <button
        className="secondary-button"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        {open
          ? initialEntry
            ? "Sulge muutmine"
            : "Sulge lisamine"
          : initialEntry
            ? "Muuda liikmeid"
            : form === "team"
              ? "Lisa võistkond"
              : "Lisa osaleja"}
      </button>
      {open ? (
        <form
          ref={formRef}
          action={action}
          onSubmit={onSubmit}
          className="form-card registration-form inline-result-registration"
        >
          <fieldset disabled={pending}>
            <input name="eventId" type="hidden" value={eventId} />
            <input name="sportId" type="hidden" value={sportId} />
            {initialEntry && (
              <input name="entryId" type="hidden" value={initialEntry.id} />
            )}
            {form === "team" ? (
              <>
                <TeamSchoolChoice
                  members={members}
                  chosen={chosenSchool}
                  onChange={setChosenSchool}
                  schools={institutions}
                  allowMixed={allowMixedInstitutions}
                />
                <label>
                  Võistkonna nimi *
                  <input
                    name="teamName"
                    required
                    maxLength={240}
                    defaultValue={initialEntry?.name}
                  />
                </label>
              </>
            ) : null}
            {form === "team" && !!teamMinWomen ? (
              <p>
                Võistkonnas peab olema vähemalt {teamMinWomen} naisosalejat.
              </p>
            ) : null}
            <ParticipantPicker
              compact
              value={members}
              onSelectionChange={setMembers}

              eventId={eventId}
              multiple={form === "team"}
              maximum={form === "team" ? (teamMaxSize ?? 50) : 1}
              minimum={teamMinSize ?? 2}
            />
            {!initialEntry && (
              <div className="result-entry-fields">
                {resultType === "manual_place" && (
                  <label>
                    Koht
                    <input
                      name="manualPlace"
                      type="number"
                      onKeyDown={preventResultNumberStepping}
                      min="1"
                      step="1"
                      style={{ maxWidth: 120 }}
                    />
                  </label>
                )}
                {(resultType === "points" ||
                  resultType === "points_and_time") &&
                  (pointsSegmentsCount ? (
                    Array.from({ length: pointsSegmentsCount }, (_, i) => (
                      <label key={i}>
                        Vahetulemus {i + 1}
                        <input
                          name={`pointSegment_${i}`}
                          type="number"
                          onKeyDown={preventResultNumberStepping}
                          step="0.0001"
                        />
                      </label>
                    ))
                  ) : (
                    <label>
                      {distanceUnit ? `Kaugus (${distanceUnit})` : "Punktid"}
                      <input
                        name="points"
                        type="number"
                        onKeyDown={preventResultNumberStepping}
                        step="0.0001"
                      />
                    </label>
                  ))}
                {(resultType === "time" ||
                  resultType === "points_and_time") && (
                  <>
                    {timeHasSeparateStart && (
                      <TimeFields
                        prefix="start"
                        label="Stardiaeg"
                        value={null}
                      />
                    )}
                    <TimeFields
                      prefix="finish"
                      label={timeHasSeparateStart ? "Lõpuaeg" : "Aeg"}
                      value={null}
                    />
                  </>
                )}
                {resultType === "non_stop" && (
                  <>
                    <TimeFields prefix="net" label="Jooksu aeg" value={null} />
                    <label>
                      Kuulitõuge (m)
                      <input
                        name="shotPut"
                        type="number"
                        onKeyDown={preventResultNumberStepping}
                        min="0"
                        step="0.01"
                      />
                    </label>
                    <label>
                      Kaugushüpe (m)
                      <input
                        name="longJump"
                        type="number"
                        onKeyDown={preventResultNumberStepping}
                        min="0"
                        step="0.01"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
            {state.needsLimitConfirmation && (
              <label className="toggle-row warning-toggle">
                <input name="confirmOverLimit" type="checkbox" />
                Kinnitan teadliku registreerimislimiidi ületamise
              </label>
            )}
            <div className="form-actions">
              <button
                className="secondary-button"
                type="submit"
                disabled={pending}
              >
                {pending
                  ? "Salvestan…"
                  : initialEntry
                    ? "Salvesta liikmed"
                    : form === "team"
                      ? "Lisa võistkond"
                      : "Lisa osaleja"}
              </button>
            </div>
            <p
              className="manual-participant-feedback"
              role="status"
              aria-live="polite"
            >
              {lastAdded}
            </p>
          </fieldset>
          {state.error ? (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
