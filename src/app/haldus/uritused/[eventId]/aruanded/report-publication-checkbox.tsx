"use client";

import { useState } from "react";

export function ReportPublicationCheckbox({
  label,
  initialValue,
  disabled,
  save,
}: {
  label: string;
  initialValue: boolean;
  disabled: boolean;
  save: (visible: boolean) => Promise<boolean>;
}) {
  const [checked, setChecked] = useState(initialValue);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function change(visible: boolean) {
    setPending(true);
    setError("");
    setChecked(visible);
    try {
      if (!(await save(visible))) throw new Error();
    } catch {
      setChecked(!visible);
      setError("Nähtavust ei saanud salvestada. Proovi uuesti.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div aria-busy={pending}>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled || pending}
          onChange={(event) => void change(event.currentTarget.checked)}
        />
        {label}
      </label>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
