"use client";

import Image from "next/image";
import { FilePicker } from "@/components/file-picker";
import { useActionState } from "react";
import { saveSchoolAction } from "./actions";

export function SchoolForm({
  school,
}: {
  school?: {
    id: string;
    fullName: string;
    shortName: string;
    logoPath: string | null;
  };
}) {
  const [state, action, pending] = useActionState(saveSchoolAction, {});
  return (
    <form action={action} className="school-catalog-form">
      {school ? <input name="id" type="hidden" value={school.id} /> : null}
      <label>
        Täisnimi
        <input
          name="fullName"
          defaultValue={school?.fullName}
          maxLength={240}
          required
        />
      </label>
      <label>
        Lühinimi
        <input
          name="shortName"
          defaultValue={school?.shortName}
          maxLength={80}
          required
        />
      </label>
      <div className="app-file-field">
        <span className="app-file-field-label">
          Logo (PNG, JPG või WebP, kuni 2 MB)
        </span>
        <FilePicker
          name="logo"
          accept="image/png,image/jpeg,image/webp"
          ariaLabel="Kõrgkooli logo fail"
          buttonLabel="Vali fail"
        />
      </div>
      {school?.logoPath ? (
        <div>
          <Image
            src={school.logoPath}
            alt={school.fullName + " logo"}
            width={64}
            height={64}
            unoptimized
            style={{ objectFit: "contain" }}
          />
          <label>
            <input type="checkbox" name="removeLogo" /> Eemalda logo
          </label>
        </div>
      ) : null}
      <button className="secondary-button" disabled={pending} type="submit">
        {pending ? "Salvestan…" : school ? "Salvesta" : "Lisa kõrgkool"}
      </button>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
