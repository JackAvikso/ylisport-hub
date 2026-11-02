"use client";

import { TimeFields } from "./result-row";
import { TeamSchoolChoice } from "@/components/team-school-choice";
import { useActionState, useState } from "react";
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
  pointsSegmentsCount,
  timeHasSeparateStart,
  initialEntry,
}: {
  resultType:
    "points" | "manual_place" | "time" | "points_and_time" | "non_stop";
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
  const [state, action, pending] = useActionState(
    async (previous: ResultActionState, data: FormData) => {
      const next = await addResultParticipantAction(previous, data);
      if (next.success) {
        setOpen(false);
        if (!initialEntry) {
          setMembers([]);
          setChosenSchool("");
        }
      }
      return next;
    },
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
              value={members}
              onSelectionChange={setMembers}

              eventId={eventId}
              multiple={form === "team"}
              maximum={form === "team" ? (teamMaxSize ?? 50) : 1}
              minimum={teamMinSize ?? 2}
            />
            {!initialEntry && (
              <div className="result-entry-fields">
                <p className="muted-text">
                  Tulemus (vabatahtlik) — võid lisada ka hiljem.
                </p>
                {resultType === "manual_place" && (
                  <label>
                    Koht
                    <input
                      name="manualPlace"
                      type="number"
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
                          step="0.0001"
                        />
                      </label>
                    ))
                  ) : (
                    <label>
                      Punktid
                      <input name="points" type="number" step="0.0001" />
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
                      <input name="shotPut" type="number" min="0" step="0.01" />
                    </label>
                    <label>
                      Kaugushüpe (m)
                      <input
                        name="longJump"
                        type="number"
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
          </fieldset>
          {state.error ? (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          ) : null}
        </form>
      ) : null}
    </>
  );
}
