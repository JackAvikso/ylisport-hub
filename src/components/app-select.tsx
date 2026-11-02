"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type SelectChange = {
  target: HTMLSelectElement;
  currentTarget: HTMLSelectElement;
};

type OptionProps = {
  value?: string | number;
  disabled?: boolean;
  children?: ReactNode;
};

export function AppSelect({
  children,
  name,
  id,
  value,
  defaultValue,
  disabled = false,
  required = false,
  className = "",
  onChange,
  onBlur,
  ...props
}: {
  children: ReactNode;
  name?: string;
  id?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  onChange?: (event: SelectChange) => void;
  onBlur?: () => void;
  "aria-label"?: string;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nativeRef = useRef<HTMLSelectElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const options = useMemo(
    () =>
      Children.toArray(children).flatMap((child) => {
        if (!isValidElement<OptionProps>(child) || child.type !== "option")
          return [];
        return [
          {
            value: String(child.props.value ?? child.props.children ?? ""),
            label: child.props.children,
            disabled: Boolean(child.props.disabled),
          },
        ];
      }),
    [children],
  );
  const [localValue, setLocalValue] = useState(() =>
    String(value ?? defaultValue ?? options[0]?.value ?? ""),
  );
  const currentValue = String(value ?? localValue);
  const selected =
    options.find((option) => option.value === currentValue) ?? options[0];
  const [open, setOpen] = useState(false);
  const [portalRoot, setPortalRoot] = useState<Element | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
    above: false,
  });

  useLayoutEffect(() => {
    if (!open) return;
    const positionMenu = () => {
      const bounds = triggerRef.current?.getBoundingClientRect();
      if (!bounds) return;
      const roomBelow = window.innerHeight - bounds.bottom;
      const openAbove = roomBelow < 280 && bounds.top > roomBelow;
      setMenuPosition({
        top: openAbove ? bounds.top - 4 : bounds.bottom + 4,
        left: bounds.left,
        width: bounds.width,
        above: openAbove,
      });
    };
    positionMenu();
    window.addEventListener("resize", positionMenu);
    window.addEventListener("scroll", positionMenu, true);
    return () => {
      window.removeEventListener("resize", positionMenu);
      window.removeEventListener("scroll", positionMenu, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) optionRefs.current[focusedIndex]?.focus();
  }, [focusedIndex, open]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (
        !rootRef.current?.contains(event.target as Node) &&
        !menuRef.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function openOptions(direction: "first" | "last" | "selected" = "selected") {
    setPortalRoot(
      rootRef.current?.closest("dialog") ??
        rootRef.current?.closest(".management-shell") ??
        document.body,
    );
    const enabled = options
      .map((option, index) => (option.disabled ? -1 : index))
      .filter((index) => index >= 0);
    if (!enabled.length) return;
    const selectedIndex = options.findIndex(
      (option) => option.value === currentValue && !option.disabled,
    );
    setFocusedIndex(
      direction === "last"
        ? enabled[enabled.length - 1]
        : direction === "first"
          ? enabled[0]
          : selectedIndex >= 0
            ? selectedIndex
            : enabled[0],
    );
    setOpen(true);
  }

  function moveFocus(index: number, step: -1 | 1) {
    for (let offset = 1; offset <= options.length; offset++) {
      const next =
        (index + step * offset + options.length * offset) % options.length;
      if (!options[next].disabled) {
        setFocusedIndex(next);
        break;
      }
    }
  }

  function choose(nextValue: string) {
    const native = nativeRef.current;
    if (!native) return;
    native.value = nextValue;
    if (value === undefined) setLocalValue(nextValue);
    onChange?.({ target: native, currentTarget: native });
    native.dispatchEvent(new Event("change", { bubbles: true }));
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div
      className={`form-dropdown app-select${open ? " is-open" : ""}${className ? ` ${className}` : ""}`}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          !menuRef.current?.contains(event.relatedTarget as Node)
        ) {
          setOpen(false);
          onBlur?.();
        }
      }}
      ref={rootRef}
    >
      <button
        aria-controls={`${controlId}-options`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={props["aria-label"]}
        className="form-dropdown-trigger"
        disabled={disabled}
        id={controlId}
        onClick={() => (open ? setOpen(false) : openOptions())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openOptions(event.key === "ArrowUp" ? "last" : "first");
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        ref={triggerRef}
        role="combobox"
        type="button"
      >
        <span className={currentValue ? "" : "form-dropdown-placeholder"}>
          {selected?.label ?? "Vali"}
        </span>
        <span aria-hidden="true" className="form-dropdown-chevron">
          ⌄
        </span>
      </button>
      <select
        aria-hidden="true"
        className="app-select-native"
        disabled={disabled}
        name={name}
        onChange={(event) => {
          if (value === undefined) setLocalValue(event.target.value);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
          openOptions("first");
        }}
        ref={nativeRef}
        required={required}
        tabIndex={-1}
        value={currentValue}
      >
        {children}
      </select>
      {open
        ? createPortal(
            <div
              className={`form-dropdown-options app-select-options${menuPosition.above ? " opens-above" : ""}`}
              id={`${controlId}-options`}
              ref={menuRef}
              role="listbox"
              style={{
                top: menuPosition.top,
                left: menuPosition.left,
                width: menuPosition.width,
              }}
            >
              {options.map((option, index) => (
                <button
                  aria-selected={option.value === currentValue}
                  className="form-dropdown-option"
                  disabled={option.disabled}
                  key={`${option.value}-${index}`}
                  onClick={() => choose(option.value)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                      event.preventDefault();
                      moveFocus(index, event.key === "ArrowDown" ? 1 : -1);
                    } else if (event.key === "Home" || event.key === "End") {
                      event.preventDefault();
                      openOptions(event.key === "Home" ? "first" : "last");
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      setOpen(false);
                      triggerRef.current?.focus();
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
            </div>,
            portalRoot ?? document.body,
          )
        : null}
    </div>
  );
}
