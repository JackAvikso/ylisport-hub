"use client";

import { AppSelect } from "@/components/app-select";
import { useEffect, useRef, useState } from "react";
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
  const formRef = useRef<HTMLFormElement>(null);
  const saved = useRef("");
  const busy = useRef(false);
  const queued = useRef<FormData | null>(null);
  const [state, setState] = useState<LodgingBookingState>({});
  const [pending, setPending] = useState(false);
  const fingerprint = (data: FormData) => JSON.stringify([...data.entries()]);

  useEffect(() => {
    if (formRef.current)
      saved.current = fingerprint(new FormData(formRef.current));
    const warn = (event: BeforeUnloadEvent) => {
      if (
        busy.current ||
        (formRef.current &&
          saved.current !== fingerprint(new FormData(formRef.current)))
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  async function save() {
    if (!formRef.current || !editable) return;
    queued.current = new FormData(formRef.current);
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      while (queued.current) {
        const data = queued.current;
        queued.current = null;
        const snapshot = fingerprint(data);
        if (snapshot === saved.current) continue;
        const result = await updateLodgingBookingAction({}, data);
        if (result.error) {
          setState(result);
          queued.current = null;
          break;
        }
        saved.current = snapshot;
        setState({});
      }
    } catch {
      setState({
        error: "Salvestamine ebaõnnestus. Valikud on alles; proovi uuesti.",
      });
      queued.current = null;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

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
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="lodging-allocation-row"
    >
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
        onBlur={() => void save()}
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
        onBlur={() => void save()}
      >
        <option value="available">Kasutuses</option>
        <option value="reserved">Reservis</option>
      </AppSelect>
      <span className="lodging-price">{total}</span>
      {state.error ? (
        <button className="secondary-button" disabled={pending} type="submit">
          Proovi uuesti
        </button>
      ) : (
        <span aria-live="polite">{pending ? "Salvestan…" : ""}</span>
      )}
      <span
        aria-live="polite"
        className={
          state.error
            ? "form-error lodging-save-feedback"
            : "inline-success lodging-save-feedback"
        }
      >
        {state.error ?? ""}
      </span>
    </form>
  );
}
