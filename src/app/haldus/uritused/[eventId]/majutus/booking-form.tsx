"use client";

import { AppSelect } from "@/components/app-select";
import { useActionState } from "react";
import {
  type LodgingBookingState,
  updateLodgingBookingAction,
} from "./actions";

type LodgingBookingFormProps = {
  bookingId: string;
  description: string;
  eventId: string;
  label: string;
  schoolId: string | null;
  organizerAssigned: boolean;
  sponsorAssigned: boolean;
  schools: Array<{ id: string; name: string }>;
  state: "available" | "reserved";
  total: string;
  editable: boolean;
};

const initialState: LodgingBookingState = {};

export function LodgingBookingForm({
  bookingId,
  description,
  eventId,
  label,
  schoolId,
  organizerAssigned,
  sponsorAssigned,
  schools,
  state: initialBookingState,
  total,
  editable,
}: LodgingBookingFormProps) {
  const [state, action, pending] = useActionState(
    updateLodgingBookingAction,
    initialState,
  );

  if (!editable) {
    const owner = organizerAssigned
      ? "Korraldaja"
      : sponsorAssigned
        ? "Sponsor"
        : schools.find((school) => school.id === schoolId)?.name || "Määramata";
    return (
      <div className="lodging-allocation-row lodging-allocation-readonly">
        <div className="lodging-allocation-room-label">
          <strong>{label}</strong>
          <small>{description}</small>
        </div>
        <span>{owner}</span>
        <span>
          {initialBookingState === "reserved" ? "Reservis" : "Kasutuses"}
        </span>
        <span className="lodging-price">{total}</span>
      </div>
    );
  }

  return (
    <form action={action} className="lodging-allocation-row">
      <input name="eventId" type="hidden" value={eventId} />
      <input name="bookingId" type="hidden" value={bookingId} />
      <div className="lodging-allocation-room-label">
        <strong>{label}</strong>
        <small>{description}</small>
      </div>
      <AppSelect
        aria-label={`${label}: kõrgkool, korraldaja või sponsor`}
        defaultValue={
          organizerAssigned
            ? "organizer"
            : sponsorAssigned
              ? "sponsor"
              : (schoolId ?? "")
        }
        name="lodgingSchoolId"
      >
        <option value="">Määramata</option>
        <option value="organizer">Korraldaja</option>
        <option value="sponsor">Sponsor</option>
        {schools.map((school) => (
          <option key={school.id} value={school.id}>
            {school.name}
          </option>
        ))}
      </AppSelect>
      <AppSelect
        aria-label={`${label}: olek`}
        defaultValue={initialBookingState}
        name="state"
      >
        <option value="available">Kasutuses</option>
        <option value="reserved">Reservis</option>
      </AppSelect>
      <span className="lodging-price">{total}</span>
      <button className="secondary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : "Salvesta"}
      </button>
      <span
        aria-live="polite"
        className={
          state.error
            ? "form-error lodging-save-feedback"
            : "inline-success lodging-save-feedback"
        }
      >
        {state.error ?? state.success ?? ""}
      </span>
    </form>
  );
}
