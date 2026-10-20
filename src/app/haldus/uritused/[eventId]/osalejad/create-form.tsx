"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { FormDropdown } from "@/components/form-dropdown";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { createParticipantAction } from "./actions";

export function ParticipantCreateForm({
  eventId,
  schools,
}: {
  eventId: string;
  schools: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createParticipantAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const onSubmit = usePersistentFormSubmit(action);
  const [sex, setSex] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [missingField, setMissingField] = useState<
    "sex" | "institutionId" | null
  >(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state]);

  function submit(event: FormEvent<HTMLFormElement>) {
    const missing = !sex ? "sex" : !institutionId ? "institutionId" : null;
    if (missing) {
      event.preventDefault();
      setMissingField(missing);
      formRef.current
        ?.querySelector<HTMLButtonElement>(
          missing === "sex" ? "#participant-sex" : "#participant-school",
        )
        ?.focus();
      return;
    }
    setMissingField(null);
    onSubmit(event);
  }

  return (
    <form
      action={action}
      className="participant-create-form"
      onReset={() => {
        setSex("");
        setInstitutionId("");
        setMissingField(null);
      }}
      onSubmit={submit}
      ref={formRef}
    >
      <input name="eventId" type="hidden" value={eventId} />
      <label>
        ID number *
        <input
          autoComplete="off"
          inputMode="numeric"
          maxLength={80}
          name="externalId"
          pattern="[0-9]+"
          placeholder="Näiteks 123"
          required
        />
      </label>
      <label>
        Nimi *
        <input maxLength={240} name="fullName" required />
      </label>
      <div className="form-dropdown-field">
        <label htmlFor="participant-sex">Sugu *</label>
        <FormDropdown
          id="participant-sex"
          invalid={missingField === "sex"}
          name="sex"
          onChange={(value) => {
            setSex(value);
            setMissingField(null);
          }}
          options={[
            { value: "M", label: "M" },
            { value: "N", label: "N" },
          ]}
          placeholder="Vali sugu"
          value={sex}
        />
      </div>
      <div className="form-dropdown-field">
        <label htmlFor="participant-school">Kõrgkool *</label>
        <FormDropdown
          id="participant-school"
          invalid={missingField === "institutionId"}
          name="institutionId"
          onChange={(value) => {
            setInstitutionId(value);
            setMissingField(null);
          }}
          options={[
            ...schools.map((school) => ({
              value: school.id,
              label: school.name,
            })),
            { value: "__new__", label: "Lisa uus kõrgkool…" },
          ]}
          placeholder="Vali kõrgkool"
          value={institutionId}
        />
      </div>
      <label>
        Uue kõrgkooli nimi
        <input
          maxLength={240}
          name="newInstitutionName"
          placeholder="Täida, kui valid „Lisa uus kõrgkool”"
        />
      </label>
      <label>
        Kommentaar
        <input name="comment" />
      </label>
      <div className="participant-create-actions">
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Lisan…" : "Lisa osaleja"}
        </button>
        <span>ID peab olema vaba number.</span>
      </div>
      {missingField ? (
        <p
          className="form-error"
          id={
            missingField === "sex"
              ? "participant-sex-error"
              : "participant-school-error"
          }
          role="alert"
        >
          {missingField === "sex" ? "Vali osaleja sugu." : "Vali kõrgkool."}
        </p>
      ) : null}
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success" role="status">
          {state.success}{" "}
          <Link href={`?q=${encodeURIComponent(state.externalId ?? "")}`}>
            Kuva osaleja nimekirjas
          </Link>
        </p>
      ) : null}
    </form>
  );
}
