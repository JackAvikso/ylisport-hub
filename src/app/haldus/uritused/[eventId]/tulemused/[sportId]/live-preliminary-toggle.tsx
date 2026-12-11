"use client";

import { useId, useState } from "react";

export function LivePreliminaryToggle({
  initialValue,
  save,
}: {
  initialValue: boolean;
  save: (visible: boolean) => Promise<boolean>;
}) {
  const helpId = useId();
  const [visible, setVisible] = useState(initialValue);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function change(next: boolean) {
    setPending(true);
    setError("");
    try {
      if (!(await save(next))) throw new Error();
      setVisible(next);
    } catch {
      setError("Nähtavust ei saanud muuta. Värskenda lehte ja proovi uuesti.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="live-preliminary-toggle">
      <div className="live-preliminary-control">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={visible}
            disabled={pending}
            onChange={(event) => void change(event.currentTarget.checked)}
          />
          Näita esialgseid tulemusi veebis
        </label>
        <span className="live-preliminary-help">
          <button
            type="button"
            className="live-preliminary-help-icon"
            aria-label="Esialgsete tulemuste avaldamise info"
            aria-describedby={helpId}
          >
            i
          </button>
          <span
            id={helpId}
            role="tooltip"
            className="live-preliminary-help-text"
          >
            Sisselülitamisel kuvatakse salvestatud tulemused avalikul lehel
            esialgsetena ka sisestamise ajal. Ala lisandub avalikku
            koondarvestusse pärast sisestamise peatamist, kui lüliti on sees.
            Lülita see tulemuste sisestamise ajal sisse, kui tahad, et osalejad
            näeksid jooksvaid tulemusi, kasulik näiteks kui on eelvoorudega ala.
          </span>
        </span>
      </div>
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
