"use client";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type FocusEvent,
} from "react";
import {
  ResultAutosaveQueue,
  formFingerprint,
  type AutosaveResponse,
} from "./result-autosave-queue";

export function useResultBlurSave(
  action: (
    previous: AutosaveResponse,
    data: FormData,
  ) => Promise<AutosaveResponse>,
  version: number,
  editable: boolean,
) {
  const ref = useRef<HTMLFormElement>(null);
  const queue = useRef<ResultAutosaveQueue | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    queue.current = new ResultAutosaveQueue(
      version,
      new FormData(form),
      (data) => action({}, data),
      setError,
    );
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (
        editable &&
        queue.current &&
        (queue.current.busy ||
          formFingerprint(new FormData(form)) !== queue.current.saved)
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
    // Keep the baseline and serialized saves across server refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, editable]);
  useEffect(() => {
    if (queue.current && !queue.current.busy) queue.current.version = version;
  }, [version]);
  function save() {
    const form = ref.current;
    if (!editable || !form || !queue.current) return;
    if (!form.checkValidity()) {
      setError(
        "Kontrolli sisestatud väärtust: mõni arv ei vasta välja lubatud vahemikule.",
      );
      return;
    }
    void queue.current.enqueue(new FormData(form));
  }
  function onBlur(event: FocusEvent<HTMLFormElement>) {
    const target = event.target as HTMLElement;
    if (!target.matches("input, select, textarea, [role=combobox]")) return;
    const next = event.relatedTarget as HTMLElement | null;
    const timeFields = target.closest("[data-result-time-fields]");
    if (timeFields?.contains(next)) return;
    if (
      target.getAttribute("role") === "combobox" &&
      next?.closest("[role=listbox]")
    )
      return;
    // Let controlled selects/checkboxes finish updating before reading the row.
    queueMicrotask(save);
  }
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save();
  }
  return { formProps: { ref, onBlur, onSubmit }, error, retry: save };
}
