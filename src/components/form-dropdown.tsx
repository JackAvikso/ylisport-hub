"use client";

import { useEffect, useRef, useState } from "react";

type Option = { value: string; label: string };

export function FormDropdown({
  id,
  name,
  value,
  placeholder,
  options,
  onChange,
  invalid = false,
}: {
  id: string;
  name: string;
  value: string;
  placeholder: string;
  options: Option[];
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const internalTriggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[focusedIndex]?.focus();
  }, [focusedIndex, open]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function openOptions(direction: "first" | "last" | "selected" = "selected") {
    const selectedIndex = options.findIndex((option) => option.value === value);
    setFocusedIndex(
      direction === "last"
        ? options.length - 1
        : direction === "first"
          ? 0
          : Math.max(0, selectedIndex),
    );
    setOpen(true);
  }

  function focusTrigger() {
    internalTriggerRef.current?.focus();
  }

  return (
    <div
      className={open ? "form-dropdown is-open" : "form-dropdown"}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      ref={rootRef}
    >
      <input name={name} ref={inputRef} type="hidden" value={value} />
      <button
        aria-controls={`${id}-options`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-describedby={invalid ? `${id}-error` : undefined}
        className="form-dropdown-trigger"
        data-invalid={invalid || undefined}
        id={id}
        onClick={() => (open ? setOpen(false) : openOptions())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openOptions(event.key === "ArrowUp" ? "last" : "first");
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        ref={internalTriggerRef}
        type="button"
      >
        <span className={selected ? "" : "form-dropdown-placeholder"}>
          {selected?.label ?? placeholder}
        </span>
        <span aria-hidden="true" className="form-dropdown-chevron">
          ⌄
        </span>
      </button>
      {open ? (
        <div
          className="form-dropdown-options"
          id={`${id}-options`}
          role="listbox"
        >
          {options.map((option, index) => (
            <button
              aria-selected={option.value === value}
              className="form-dropdown-option"
              key={option.value}
              onClick={() => {
                onChange(option.value);
                inputRef.current?.dispatchEvent(
                  new Event("change", { bubbles: true }),
                );
                setOpen(false);
                focusTrigger();
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setFocusedIndex(
                    (index +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      options.length) %
                      options.length,
                  );
                } else if (event.key === "Home" || event.key === "End") {
                  event.preventDefault();
                  setFocusedIndex(
                    event.key === "Home" ? 0 : options.length - 1,
                  );
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setOpen(false);
                  focusTrigger();
                }
              }}
              ref={(node) => {
                optionRefs.current[index] = node;
              }}
              role="option"
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
