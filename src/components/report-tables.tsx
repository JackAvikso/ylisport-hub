"use client";

import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type {
  ParticipantActivityRow,
  ReportColumn,
  SchoolReportRow,
} from "@/reports/service";

function SchoolReportFrame({ children }: { children: ReactNode }) {
  return <div className="wide-report-scroll">{children}</div>;
}

function ReportSportHeading({ column }: { column: ReportColumn }) {
  return (
    <span className="report-sport-heading">
      <span className="report-sport-number">
        {String(column.number).padStart(2, "0")}
      </span>
      <span className="report-sport-name">{column.sportName}</span>
      <span className="report-sport-category">
        {column.category === "mixed" ? "Sega" : column.category}
      </span>
    </span>
  );
}

export function SchoolReportTable({
  columns,
  rows,
}: {
  columns: ReportColumn[];
  rows: SchoolReportRow[];
}) {
  return (
    <SchoolReportFrame>
      <table
        className="wide-report-table school-report"
        style={{ width: 70 + 125 + 80 + columns.length * 108 }}
      >
        <thead>
          <tr>
            <th>Koht</th>
            <th>Kõrgkool</th>
            <th>Kokku</th>
            {columns.map((column) => (
              <th className="sport-column" key={column.key} scope="col">
                <ReportSportHeading column={column} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.institutionId}>
              <td>{row.place}</td>
              <td>{row.institutionName}</td>
              <td>
                <strong>{row.total}</strong>
              </td>
              {columns.map((column) => (
                <td key={column.key}>{row.cells[column.key] ?? ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </SchoolReportFrame>
  );
}

export function ParticipantActivityTable({
  columns,
  rows,
  highlight,
}: {
  columns: ReportColumn[];
  rows: ParticipantActivityRow[];
  highlight?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rowHeight = 39;
  const overscan = 8;
  const [rowWindow, setRowWindow] = useState({
    start: 0,
    end: Math.min(40, rows.length),
    firstVisible: 0,
    lastVisible: Math.min(15, rows.length),
  });
  const columnWidths = useMemo(() => {
    const longestName = rows.reduce(
      (length, row) => Math.max(length, row.fullName.length),
      0,
    );
    const longestSchool = rows.reduce(
      (length, row) => Math.max(length, row.institutionName.length),
      "Kõrgkool".length,
    );
    return {
      "--participant-name-width": `${Math.max(190, longestName * 9 + 24)}px`,
      "--participant-school-width": `${Math.max(100, longestSchool * 9 + 24)}px`,
    } as CSSProperties;
  }, [rows]);
  function sync() {
    const element = ref.current;
    if (!element) return;
    const firstVisible = Math.min(
      rows.length,
      Math.max(0, Math.floor(element.scrollTop / rowHeight)),
    );
    const lastVisible = Math.min(
      rows.length,
      Math.ceil((element.scrollTop + element.clientHeight) / rowHeight),
    );
    setRowWindow({
      start: Math.max(0, firstVisible - overscan),
      end: Math.min(rows.length, lastVisible + overscan),
      firstVisible,
      lastVisible,
    });
  }

  function moveColumns(direction: -1 | 1) {
    ref.current?.scrollBy({
      left: direction * Math.max(380, (ref.current.clientWidth - 605) * 0.9),
      behavior: "smooth",
    });
    window.setTimeout(sync, 350);
  }

  const visibleRows = rows.slice(rowWindow.start, rowWindow.end);
  const columnCount = 5 + columns.length;
  return (
    <>
      <div className="report-column-navigation">
        <div>
          <button
            className="secondary-button"
            type="button"
            onClick={() => moveColumns(-1)}
          >
            ← Eelmised
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => moveColumns(1)}
          >
            Järgmised →
          </button>
        </div>
      </div>
      <div className="wide-report-scroll" ref={ref} onScroll={sync}>
        <table
          className="wide-report-table participant-report"
          style={columnWidths}
        >
          <thead>
            <tr>
              <th>ID</th>
              <th>Nimi</th>
              <th>Sugu</th>
              <th>Kõrgkool</th>
              <th>Kokku</th>
              {columns.map((column) => (
                <th className="sport-column" key={column.key} scope="col">
                  <ReportSportHeading column={column} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowWindow.start > 0 ? (
              <tr aria-hidden="true" className="virtual-spacer">
                <td
                  colSpan={columnCount}
                  style={{ height: rowWindow.start * rowHeight }}
                />
              </tr>
            ) : null}
            {visibleRows.map((row) => (
              <tr
                className={
                  highlight &&
                  (row.externalId
                    .toLocaleLowerCase("et-EE")
                    .includes(highlight) ||
                    row.fullName.toLocaleLowerCase("et-EE").includes(highlight))
                    ? "highlighted"
                    : ""
                }
                key={row.participantId}
              >
                <td>{row.externalId}</td>
                <td>{row.fullName}</td>
                <td>{row.sex}</td>
                <td>{row.institutionName}</td>
                <td>
                  <strong>{row.total}</strong>
                </td>
                {columns.map((column) => (
                  <td key={column.key}>{row.cells[column.key] ?? ""}</td>
                ))}
              </tr>
            ))}
            {rowWindow.end < rows.length ? (
              <tr aria-hidden="true" className="virtual-spacer">
                <td
                  colSpan={columnCount}
                  style={{ height: (rows.length - rowWindow.end) * rowHeight }}
                />
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
