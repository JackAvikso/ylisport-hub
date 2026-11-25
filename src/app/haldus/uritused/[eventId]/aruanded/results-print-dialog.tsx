"use client";

import { useId, useRef, useState } from "react";
import { printFormats, printReports } from "@/reports/print-options";

export function ResultsPrintDialog({
  eventId,
  sports,
  view,
}: {
  eventId: string;
  sports: { id: string; name: string }[];
  view: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const initial = printReports.find((report) => report.id === view);
  const [selected, setSelected] = useState<string[]>(
    initial ? [initial.id] : [],
  );
  const groups = [
    { label: "Koondarvestused", items: printReports },
    {
      label: "Spordialad",
      items: sports.map((sport) => ({ id: sport.id, label: sport.name })),
    },
  ];

  return (
    <>
      <button
        className="secondary-button"
        onClick={() => ref.current?.showModal()}
        type="button"
      >
        Prindi
      </button>
      <dialog
        aria-labelledby={heading}
        className="award-print-dialog"
        ref={ref}
      >
        <form action={`/api/events/${eventId}/reports/print`} method="post">
          <div className="award-print-heading">
            <h2 id={heading}>Prindi tulemused</h2>
            <button
              className="secondary-button"
              onClick={() => ref.current?.close()}
              type="button"
            >
              Sulge
            </button>
          </div>
          {groups.map(({ label, items }) =>
            items.length ? (
              <fieldset className="results-print-options" key={label}>
                <legend>{label}</legend>
                <div className="award-print-items">
                  {items.map((item) => (
                    <label className="results-print-item" key={item.id}>
                      <input
                        checked={selected.includes(item.id)}
                        name="items"
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setSelected((current) =>
                            checked
                              ? [...current, item.id]
                              : current.filter((id) => id !== item.id),
                          );
                        }}
                        type="checkbox"
                        value={item.id}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null,
          )}
          <fieldset className="award-print-formats">
            <legend>Vorming</legend>
            {Object.entries(printFormats).map(([format, label]) => (
              <label key={format}>
                <input
                  defaultChecked={format === "pdf"}
                  name="format"
                  type="radio"
                  value={format}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="award-print-actions">
            <span>{selected.length} valitud</span>
            <button
              className="secondary-button"
              name="scope"
              type="submit"
              value="all"
            >
              Lae kõik alla
            </button>
            <button
              className="primary-button"
              disabled={!selected.length}
              name="scope"
              type="submit"
              value="selected"
            >
              Lae valitud alla
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
