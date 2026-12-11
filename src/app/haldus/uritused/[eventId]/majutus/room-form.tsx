"use client";

import { useEffect, useRef, useState } from "react";
import { saveLodgingRoomAction } from "./actions";

export function LodgingRoomForm({
  eventId,
  bookingId,
  roomId,
  capacity,
  extraBed,
  guests,
  birthDates,
  info,
  wantsThursday,
  editable,
  expanded = false,
  manualSave = false,
}: {
  eventId: string;
  bookingId: string;
  roomId: string;
  capacity: number;
  extraBed: boolean;
  guests: Record<number, string>;
  birthDates: Record<number, string>;
  info: string;
  wantsThursday: boolean;
  editable: boolean;
  expanded?: boolean;
  manualSave?: boolean;
}) {
  const [guestNames, setGuestNames] = useState(guests);
  const [guestBirthDates, setGuestBirthDates] = useState(birthDates);
  const [checkedSlots, setCheckedSlots] = useState<Record<number, boolean>>(
    () =>
      Object.fromEntries(
        Object.keys({ ...guests, ...birthDates }).map((slot) => [slot, true]),
      ),
  );
  const formRef = useRef<HTMLFormElement>(null);
  const saved = useRef("");
  const busy = useRef(false);
  const queued = useRef<FormData | null>(null);
  const [state, setState] = useState<{ error?: string; success?: string }>({});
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
    const invalidDate = Array.from(
      formRef.current.querySelectorAll<HTMLInputElement>('input[type="date"]'),
    ).find((input) => !input.validity.valid);
    if (invalidDate) {
      setState({
        error: "Sisesta korrektne sünniaeg alates 1950. aastast kuni tänaseni.",
      });
      return;
    }
    queued.current = new FormData(formRef.current);
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      while (queued.current) {
        const data = queued.current;
        queued.current = null;
        const snapshot = fingerprint(data);
        if (snapshot === saved.current) {
          setState({ success: "Tuba salvestatud." });
          continue;
        }
        const result = await saveLodgingRoomAction({}, data);
        if (result.error) {
          setState(result);
          queued.current = null;
          break;
        }
        saved.current = snapshot;
        setState({ success: "Tuba salvestatud." });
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

  const slots = capacity + (extraBed ? 1 : 0);
  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        setState({});
        void save();
      }}
      className="lodging-room-form"
      onBlur={(event) => {
        if (
          !manualSave &&
          (event.target instanceof HTMLTextAreaElement ||
            (event.target instanceof HTMLInputElement &&
              event.target.type !== "checkbox"))
        )
          void save();
      }}
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="bookingId" type="hidden" value={bookingId} />
      <input name="roomId" type="hidden" value={roomId} />
      <div className="lodging-guest-grid">
        {Array.from({ length: slots }, (_, index) => {
          const slot = index + 1;
          return (
            <div className="lodging-guest-fields" key={slot}>
              <label>
                {slot > capacity
                  ? "Lisavoodi"
                  : expanded
                    ? `Ööbija ${slot}`
                    : `Koht ${slot}`}
                <input
                  defaultValue={guests[slot] ?? ""}
                  onChange={(event) =>
                    setGuestNames((current) => ({
                      ...current,
                      [slot]: event.target.value,
                    }))
                  }
                  onBlur={() =>
                    setCheckedSlots((current) => ({ ...current, [slot]: true }))
                  }
                  disabled={!editable}
                  name={`guest_${slot}`}
                  placeholder="Ööbija nimi"
                />
              </label>
              <label>
                Sünniaeg
                <input
                  type="date"
                  min="1950-01-01"
                  lang="et-EE"
                  name={`birthDate_${slot}`}
                  defaultValue={birthDates[slot] ?? ""}
                  onChange={(event) =>
                    setGuestBirthDates((current) => ({
                      ...current,
                      [slot]: event.target.value,
                    }))
                  }
                  onBlur={() =>
                    setCheckedSlots((current) => ({ ...current, [slot]: true }))
                  }
                  disabled={!editable}
                  max={new Date().toLocaleDateString("sv-SE", {
                    timeZone: "Europe/Tallinn",
                  })}
                  onClick={(event) => event.currentTarget.showPicker?.()}
                />
              </label>
              <p
                className="row-warning lodging-guest-warning"
                role="status"
                style={{
                  visibility:
                    checkedSlots[slot] &&
                    Boolean(guestNames[slot]?.trim()) !==
                      Boolean(guestBirthDates[slot])
                      ? "visible"
                      : "hidden",
                }}
              >
                {checkedSlots[slot] &&
                Boolean(guestNames[slot]?.trim()) !==
                  Boolean(guestBirthDates[slot]) ? (
                  <>
                    {guestNames[slot]?.trim()
                      ? "Sünniaeg on lisamata."
                      : "Ööbija nimi on lisamata."}
                  </>
                ) : null}
              </p>
            </div>
          );
        })}
      </div>
      <label className="lodging-info-field">
        Lisainfo (vajadusel)
        {expanded ? (
          <textarea
            defaultValue={info}
            disabled={!editable}
            name="info"
            rows={1}
          />
        ) : (
          <input defaultValue={info} disabled={!editable} name="info" />
        )}
      </label>
      <label className="checkbox-label">
        <input
          defaultChecked={wantsThursday}
          disabled={!editable}
          name="wantsThursday"
          type="checkbox"
          onChange={() => {
            setState({});
            if (!manualSave) void save();
          }}
        />
        {expanded ? "Saabumine neljapäeval" : "Soovin tulla neljapäeval"}
      </label>
      {editable ? (
        <button className="secondary-button" disabled={pending} type="submit">
          {pending ? "Salvestan…" : state.error ? "Proovi uuesti" : "Salvesta"}
        </button>
      ) : null}
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p
          className={`form-success${manualSave ? " lodging-save-success" : ""}`}
          role="status"
        >
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
