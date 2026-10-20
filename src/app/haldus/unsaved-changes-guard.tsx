"use client";

import { useEffect, useRef } from "react";
import { ConfirmationDialog } from "@/components/confirmation-dialog";

function dirtyForms() {
  return [
    ...document.querySelectorAll<HTMLFormElement>("form[data-dirty='true']"),
  ];
}

export function UnsavedChangesGuard() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const destinationRef = useRef<string | null>(null);

  useEffect(() => {
    const markDirty = (event: Event) => {
      const target = event.target;
      if (!(
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ))
        return;
      const form = target.closest("form");
      if (form && !form.hasAttribute("data-no-unsaved-warning"))
        form.dataset.dirty = "true";
    };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyForms().length === 0) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const followLink = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === "_blank" ||
        link.hasAttribute("download") ||
        dirtyForms().length === 0
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      destinationRef.current = link.href;
      if (!dialogRef.current?.open) dialogRef.current?.showModal();
    };
    const observer = new MutationObserver(() => {
      document
        .querySelectorAll<HTMLElement>(".form-success, .inline-success")
        .forEach((notice) => {
          const form = notice.closest("form");
          if (form) delete form.dataset.dirty;
        });
      document
        .querySelectorAll<HTMLElement>(".form-error:not([data-focused])")
        .forEach((notice) => {
          notice.dataset.focused = "true";
          notice.scrollIntoView({ behavior: "smooth", block: "center" });
          notice
            .closest("form")
            ?.querySelector<HTMLElement>(
              "[aria-invalid='true'], input:invalid, select:invalid, textarea:invalid",
            )
            ?.focus();
        });
    });
    document.addEventListener("input", markDirty, true);
    document.addEventListener("change", markDirty, true);
    document.addEventListener("click", followLink, true);
    window.addEventListener("beforeunload", beforeUnload);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("input", markDirty, true);
      document.removeEventListener("change", markDirty, true);
      document.removeEventListener("click", followLink, true);
      window.removeEventListener("beforeunload", beforeUnload);
      observer.disconnect();
    };
  }, []);

  return (
    <ConfirmationDialog
      confirmLabel="Lahku lehelt"
      description="Sellel lehel on salvestamata muudatusi, mis lähevad lahkudes kaotsi."
      dialogRef={dialogRef}
      onConfirm={() => {
        dirtyForms().forEach((form) => delete form.dataset.dirty);
        if (destinationRef.current)
          window.location.assign(destinationRef.current);
      }}
      title="Kas soovid lehelt lahkuda?"
    />
  );
}
