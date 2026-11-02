"use client";

import { useState } from "react";

export function FilePicker({
  name,
  accept,
  required = false,
  ariaLabel,
  buttonLabel = "Lae fail",
}: {
  name: string;
  accept: string;
  required?: boolean;
  ariaLabel: string;
  buttonLabel?: string;
}) {
  const [fileName, setFileName] = useState("");

  return (
    <div className="app-file-picker">
      <label className="app-file-picker-button secondary-button">
        {buttonLabel}
        <input
          name={name}
          type="file"
          accept={accept}
          required={required}
          aria-label={ariaLabel}
          onChange={(event) =>
            setFileName(event.currentTarget.files?.[0]?.name ?? "")
          }
        />
      </label>
      <span aria-live="polite">{fileName || "Faili pole valitud"}</span>
    </div>
  );
}
