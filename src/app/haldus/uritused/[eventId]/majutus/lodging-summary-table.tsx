"use client";

import { useEffect, useState } from "react";
import type { LodgingPriceGroup } from "@/lodging/catalog";

type SummaryAmounts = {
  rooms: number;
  beds: number;
  filled: number;
  total: number;
};

type SummaryRow = SummaryAmounts & {
  school: { id: string; name: string };
  typeRows: Array<
    SummaryAmounts & {
      priceGroup: LodgingPriceGroup;
      label: string;
      units: number;
    }
  >;
};

const currency = new Intl.NumberFormat("et-EE", {
  style: "currency",
  currency: "EUR",
});

function euro(cents: number) {
  return currency.format(cents / 100);
}

export function LodgingSummaryTable({
  rows,
  storagePrefix,
}: {
  rows: SummaryRow[];
  storagePrefix: string;
}) {
  const [checkedSchools, setCheckedSchools] = useState<Set<string>>(
    () => new Set(),
  );
  const [onlyUnchecked, setOnlyUnchecked] = useState(false);

  useEffect(() => {
    const checked = new Set<string>();
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (
          key?.startsWith(storagePrefix) &&
          localStorage.getItem(key) === "1"
        ) {
          checked.add(key.slice(storagePrefix.length));
        }
      }
    } catch {
      // The current page still works when storage is disabled.
    }
    queueMicrotask(() => setCheckedSchools(checked));
  }, [storagePrefix]);

  function markChecked(id: string, checked: boolean) {
    setCheckedSchools((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
    try {
      const key = storagePrefix + id;
      if (checked) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    } catch {
      // The selection remains available for the current page.
    }
  }

  const visibleRows = onlyUnchecked
    ? rows.filter(
        ({ school }) =>
          school.id !== "unassigned" && !checkedSchools.has(school.id),
      )
    : rows;
  const schoolCount = visibleRows.filter(
    ({ school }) => !["unassigned", "sponsor", "organizer"].includes(school.id),
  ).length;

  return (
    <>
      <label className="checkbox-label lodging-unassigned-filter">
        <input
          type="checkbox"
          checked={onlyUnchecked}
          onChange={(event) => setOnlyUnchecked(event.currentTarget.checked)}
        />
        Kuva ainult kontrollimata
      </label>
      {visibleRows.length === 0 ? (
        <p className="empty-state">
          {onlyUnchecked
            ? "Kontrollimata ridu ei ole."
            : "Seda tüüpi majutust ei ole."}
        </p>
      ) : null}
      <div className="simple-table lodging-school-summary">
        <div className="simple-table-row simple-table-head">
          <span>Kõrgkool (kokku kohti)</span>
          <span>Majutuse tüüp</span>
          <span>Hulk</span>
          <span>Kohti</span>
          <span>Täidetud</span>
          <span>Hind</span>
          <span className="lodging-summary-check-cell">Korras</span>
        </div>
        {visibleRows.flatMap((row) => {
          const name = row.school.name + " (" + row.beds + ")";
          const check =
            row.school.id === "unassigned" ? null : (
              <input
                type="checkbox"
                aria-label={row.school.name + ": korras"}
                checked={checkedSchools.has(row.school.id)}
                onChange={(event) =>
                  markChecked(row.school.id, event.currentTarget.checked)
                }
              />
            );
          return row.typeRows.length
            ? row.typeRows.map((typeRow, index) => (
                <div
                  className="simple-table-row"
                  key={`${row.school.id}-${typeRow.priceGroup}`}
                >
                  <strong>{index === 0 ? name : ""}</strong>
                  <span>{typeRow.label}</span>
                  <span>
                    {typeRow.priceGroup === "house"
                      ? `${typeRow.units} maja / ${typeRow.rooms} tuba`
                      : `${typeRow.rooms} tuba`}
                  </span>
                  <span>{typeRow.beds}</span>
                  <span>
                    {typeRow.filled}/{typeRow.beds}
                  </span>
                  <span>{euro(typeRow.total)}</span>
                  <span className="lodging-summary-check-cell">
                    {index === 0 ? check : null}
                  </span>
                </div>
              ))
            : [
                <div
                  className="simple-table-row"
                  key={`${row.school.id}-empty`}
                >
                  <strong>{name}</strong>
                  <span className="muted-text">
                    {row.school.id === "unassigned"
                      ? "Määramata tube ei ole"
                      : row.school.id === "sponsor" ||
                          row.school.id === "organizer"
                        ? "Tube ei ole määratud"
                        : "Majutus määramata"}
                  </span>
                  <span>0 tuba</span>
                  <span>0</span>
                  <span>0/0</span>
                  <span>{euro(0)}</span>
                  <span className="lodging-summary-check-cell">{check}</span>
                </div>,
              ];
        })}
        {visibleRows.length ? (
          <div className="simple-table-row lodging-summary-total">
            <strong>Kokku</strong>
            <span>{schoolCount} kõrgkooli</span>
            <span>
              {visibleRows.reduce((sum, row) => sum + row.rooms, 0)} tuba
            </span>
            <span>{visibleRows.reduce((sum, row) => sum + row.beds, 0)}</span>
            <span>
              {visibleRows.reduce((sum, row) => sum + row.filled, 0)}/
              {visibleRows.reduce((sum, row) => sum + row.beds, 0)}
            </span>
            <span>
              {euro(visibleRows.reduce((sum, row) => sum + row.total, 0))}
            </span>
          </div>
        ) : null}
      </div>
    </>
  );
}
