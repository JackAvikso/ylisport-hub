"use client";
import { useActionState } from "react";
import { importTeamsAction } from "./import-actions";
import { FilePicker } from "@/components/file-picker";

export function TeamImportForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState(importTeamsAction, {});
  return (
    <details className="data-panel">
      <summary>Impordi võistkonnad Excelist</summary>
      <p>
        Veerud: ID, Osaleja nimi, Kõrgkool, Sugu, Võistlusala, Võistkonna nimi.
        Kõrgkool sisesta lühendina; sugu M või N.
      </p>
      <form action={action} className="upload-form">
        <input type="hidden" name="eventId" value={eventId} />
        <FilePicker
          name="file"
          accept=".xlsx"
          required
          ariaLabel="Võistkondade Exceli fail"
        />
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Impordin…" : "Impordi võistkonnad"}
        </button>
        {state.error && (
          <p role="alert" className="form-error">
            {state.error}
          </p>
        )}
        {state.success && <p role="status">{state.success}</p>}
      </form>
    </details>
  );
}
