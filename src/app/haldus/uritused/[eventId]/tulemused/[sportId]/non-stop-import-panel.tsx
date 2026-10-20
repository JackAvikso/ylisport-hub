"use client";

import { useActionState } from "react";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { FilePicker } from "@/components/file-picker";
import {
  nonStopComponents,
  type NonStopComponent,
} from "@/domain/non-stop-workbook";
import { importNonStopAction } from "../actions";

function ComponentImport({
  component,
  eventId,
  sportId,
}: {
  component: NonStopComponent;
  eventId: string;
  sportId: string;
}) {
  const [state, action, pending] = useActionState(importNonStopAction, {});
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <div className="non-stop-import-item">
      <strong>{nonStopComponents[component].label}</strong>
      <a
        className="secondary-button"
        href={`/api/events/${eventId}/sports/${sportId}/template?component=${component}`}
      >
        Laadi näidisfail
      </a>
      <form action={action} onSubmit={onSubmit}>
        <input type="hidden" name="eventId" value={eventId} />
        <input type="hidden" name="sportId" value={sportId} />
        <input type="hidden" name="component" value={component} />
        <FilePicker
          name="file"
          accept=".xlsx"
          required
          ariaLabel={`${nonStopComponents[component].label} Exceli fail`}
        />
        <button className="primary-button" type="submit" disabled={pending}>
          {pending ? "Impordin…" : "Impordi"}
        </button>
      </form>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
    </div>
  );
}

export function NonStopImportPanel({
  eventId,
  sportId,
}: {
  eventId: string;
  sportId: string;
}) {
  return (
    <section className="non-stop-import-panel">
      <h3>Kolme alaosa Exceli import</h3>
      <p>
        Laadi iga alaosa eraldi faili. ID peab olema ürituse osalejate
        nimekirjas; sellele spordialale ette registreerida pole vaja. Esimene
        import lisab osaleja alale, järgmised täiendavad tema tulemust. Tühi
        tulemuse lahter eemaldab selle alaosa tulemuse. Jooksufailis võid täita
        stardi- ja lõpuaja või ainult netoaja. Kui mõlemad kellaajad on olemas,
        arvutatakse netoaeg nende vahena.
      </p>
      {(["run", "shot", "jump"] as const).map((component) => (
        <ComponentImport
          key={component}
          component={component}
          eventId={eventId}
          sportId={sportId}
        />
      ))}
    </section>
  );
}
