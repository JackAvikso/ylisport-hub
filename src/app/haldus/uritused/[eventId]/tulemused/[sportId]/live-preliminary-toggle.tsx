"use client";

import { useState } from "react";

export function LivePreliminaryToggle({
  initialValue,
  save,
}: {
  initialValue: boolean;
  save: (visible: boolean) => Promise<boolean>;
}) {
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
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={visible}
          disabled={pending}
          onChange={(event) => void change(event.currentTarget.checked)}
        />
        Kuva esialgsed tulemused
      </label>
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
