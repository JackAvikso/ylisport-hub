"use client";

import { AppSelect } from "@/components/app-select";
import { useActionState } from "react";
import { saveRegistrationLimitsAction } from "../actions";
import { registrationDeadlineOptions } from "@/domain/sport";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";

export function LimitsForm({
  eventId,
  sportId,
  sexMode,
  institutions,
  values,
  usage,
  deadlineMinutes,
}: {
  eventId: string;
  sportId: string;
  sexMode: "mixed" | "separate";
  institutions: Array<{ id: string; name: string }>;
  values: Record<string, number>;
  usage: Record<string, number>;
  deadlineMinutes: number;
}) {
  const [state, action, pending] = useActionState(
    saveRegistrationLimitsAction,
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  const categories =
    sexMode === "mixed" ? (["mixed"] as const) : (["M", "N"] as const);
  return (
    <form
      action={action}
      autoComplete="off"
      onSubmit={onSubmit}
      className="form-card"
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="sportId" type="hidden" value={sportId} />
      <label className="registration-deadline-select">
        Registreerimine suletakse enne ala algust
        <AppSelect
          name="registrationDeadlineMinutes"
          defaultValue={deadlineMinutes}
        >
          {registrationDeadlineOptions.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes >= 60
                ? minutes % 60 === 0
                  ? `${minutes / 60} h`
                  : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
                : `${minutes} min`}
            </option>
          ))}
        </AppSelect>
      </label>
      <div className={`limits-grid limits-${categories.length}`}>
        <strong>Kõrgkool</strong>
        {categories.map((category) => (
          <strong key={category}>
            {category === "mixed"
              ? "Ühine limiit"
              : category === "M"
                ? "Meeste limiit"
                : "Naiste limiit"}
          </strong>
        ))}
        {institutions.flatMap((institution) => [
          <span key={`${institution.id}_name`}>{institution.name}</span>,
          ...categories.map((category) => {
            const key = `${institution.id}_${category}`;
            const used = usage[key] ?? 0;
            const maximum = values[key] ?? 0;
            return (
              <label className={used > maximum ? "limit-over" : ""} key={key}>
                <input
                  aria-label={`${institution.name} ${category}`}
                  name={`limit_${institution.id}_${category}`}
                  type="number"
                  min="0"
                  max="9999"
                  defaultValue={maximum || ""}
                  placeholder="0"
                />
                <small>
                  {used}/{maximum}
                </small>
              </label>
            );
          }),
        ])}
      </div>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
      <div className="form-actions">
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : "Salvesta limiidid"}
        </button>
      </div>
    </form>
  );
}
