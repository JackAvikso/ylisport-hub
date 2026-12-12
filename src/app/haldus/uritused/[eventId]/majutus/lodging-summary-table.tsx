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
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);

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

  const isSchool = ({ school }: SummaryRow) =>
    !["unassigned", "sponsor", "organizer"].includes(school.id);
  const visibleRows = rows.filter(
    (row) =>
      (!onlyUnchecked || !checkedSchools.has(row.school.id)) &&
      (!onlyIncomplete || (isSchool(row) && row.filled < row.beds)),
  );
  const schoolCount = visibleRows.filter(isSchool).length;

  return (
    <>
      <div className="lodging-summary-filters">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={onlyUnchecked}
            onChange={(event) => setOnlyUnchecked(event.currentTarget.checked)}
          />
          Kuva kontrollimata
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={onlyIncomplete}
            onChange={(event) => setOnlyIncomplete(event.currentTarget.checked)}
          />
          Kuva täitmata
        </label>
      </div>
      {visibleRows.length === 0 ? (
        <p className="empty-state">
          {onlyIncomplete
            ? "Valitud filtritega täitmata kohti ei ole."
            : onlyUnchecked
              ? "Kontrollimata ridu ei ole."
              : "Seda tüüpi majutust ei ole."}
        </p>
      ) : null}
      <div className="simple-table lodging-school-summary">
        <table>
          <thead>
            <tr className="simple-table-head">
              <th scope="col">Kõrgkool (kokku kohti)</th>
              <th scope="col">Majutuse tüüp</th>
              <th scope="col">Hulk</th>
              <th scope="col">Kohti</th>
              <th scope="col">Täidetud</th>
              <th scope="col">Hind</th>
              <th scope="col" className="lodging-summary-check-cell">
                Korras
              </th>
            </tr>
          </thead>
          {visibleRows.map((row) => {
            const { id, name } = row.school;
            const schoolLabel = name + " (" + row.beds + ")";
            const check = (
              <input
                type="checkbox"
                aria-label={name + ": korras"}
                checked={checkedSchools.has(id)}
                onChange={(event) =>
                  markChecked(id, event.currentTarget.checked)
                }
              />
            );

            return (
              <tbody key={id}>
                {row.typeRows.length ? (
                  row.typeRows.map((typeRow, index) => (
                    <tr key={typeRow.priceGroup}>
                      {index === 0 ? (
                        <th scope="rowgroup" rowSpan={row.typeRows.length}>
                          {schoolLabel}
                        </th>
                      ) : null}
                      <td>{typeRow.label}</td>
                      <td>
                        {typeRow.priceGroup === "house"
                          ? typeRow.units + " maja / " + typeRow.rooms + " tuba"
                          : typeRow.rooms + " tuba"}
                      </td>
                      <td>{typeRow.beds}</td>
                      <td>
                        {typeRow.filled}/{typeRow.beds}
                        {typeRow.beds > 0 && typeRow.filled >= typeRow.beds ? (
                          <span
                            className="lodging-summary-complete"
                            role="img"
                            aria-label="Kõik kohad täidetud"
                          >
                            ✓
                          </span>
                        ) : null}
                      </td>
                      <td>{euro(typeRow.total)}</td>
                      {index === 0 ? (
                        <td
                          className="lodging-summary-check-cell"
                          rowSpan={row.typeRows.length}
                        >
                          {check}
                        </td>
                      ) : null}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <th scope="rowgroup">{schoolLabel}</th>
                    <td className="muted-text">
                      {id === "unassigned"
                        ? "Määramata tube ei ole"
                        : id === "sponsor" || id === "organizer"
                          ? "Tube ei ole määratud"
                          : "Majutus määramata"}
                    </td>
                    <td>0 tuba</td>
                    <td>0</td>
                    <td>0/0</td>
                    <td>{euro(0)}</td>
                    <td className="lodging-summary-check-cell">{check}</td>
                  </tr>
                )}
              </tbody>
            );
          })}
          {visibleRows.length ? (
            <tfoot>
              <tr className="lodging-summary-total">
                <th scope="row">Kokku</th>
                <td>{schoolCount} kõrgkooli</td>
                <td>
                  {visibleRows.reduce((sum, row) => sum + row.rooms, 0)} tuba
                </td>
                <td>{visibleRows.reduce((sum, row) => sum + row.beds, 0)}</td>
                <td>
                  {visibleRows.reduce((sum, row) => sum + row.filled, 0)}/
                  {visibleRows.reduce((sum, row) => sum + row.beds, 0)}
                </td>
                <td>
                  {euro(visibleRows.reduce((sum, row) => sum + row.total, 0))}
                </td>
                <td />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </>
  );
}
