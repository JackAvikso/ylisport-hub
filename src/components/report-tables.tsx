"use client";

import { useRef, useState, type ReactNode } from "react";
import type {
  ParticipantActivityRow,
  ReportColumn,
  SchoolReportRow,
} from "@/reports/service";

function WideReportFrame({
  columnCount,
  fixedWidth,
  children,
}: {
  columnCount: number;
  fixedWidth: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(1);
  const [visible, setVisible] = useState(Math.min(10, columnCount));
  function sync() {
    const element = ref.current;
    if (!element) return;
    const available = Math.max(95, element.clientWidth - fixedWidth);
    const nextVisible = Math.max(1, Math.floor(available / 95));
    const nextStart = Math.min(
      Math.max(1, Math.floor(element.scrollLeft / 95) + 1),
      Math.max(1, columnCount - nextVisible + 1),
    );
    setVisible(Math.min(nextVisible, columnCount));
    setStart(nextStart);
  }
  function move(direction: -1 | 1) {
    ref.current?.scrollBy({
      left:
        direction * Math.max(380, (ref.current.clientWidth - fixedWidth) * 0.9),
      behavior: "smooth",
    });
    window.setTimeout(sync, 350);
  }
  return (
    <>
      <div className="report-column-navigation">
        <span>
          {columnCount} arvestuskategooriat · nähtaval {columnCount ? start : 0}
          –{Math.min(columnCount, start + visible - 1)} / {columnCount}
        </span>
        <div>
          <button
            className="secondary-button"
            type="button"
            onClick={() => move(-1)}
          >
            ← Eelmised
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => move(1)}
          >
            Järgmised →
          </button>
        </div>
      </div>
      <div className="wide-report-scroll" ref={ref} onScroll={sync}>
        {children}
      </div>
    </>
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
    <WideReportFrame columnCount={columns.length} fixedWidth={380}>
      <table className="wide-report-table school-report">
        <thead>
          <tr>
            <th>Koht</th>
            <th>Kõrgkool</th>
            <th>Kokku</th>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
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
    </WideReportFrame>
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
  const [columnWindow, setColumnWindow] = useState({
    start: 1,
    visible: Math.min(10, columns.length),
  });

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
    const available = Math.max(95, element.clientWidth - 605);
    const visible = Math.max(1, Math.floor(available / 95));
    setColumnWindow({
      start: Math.min(
        Math.max(1, Math.floor(element.scrollLeft / 95) + 1),
        Math.max(1, columns.length - visible + 1),
      ),
      visible: Math.min(visible, columns.length),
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
        <span>
          {columns.length} arvestuskategooriat · nähtaval veerud{" "}
          {columns.length ? columnWindow.start : 0}–
          {Math.min(
            columns.length,
            columnWindow.start + columnWindow.visible - 1,
          )}{" "}
          / {columns.length} · read{" "}
          {rows.length ? rowWindow.firstVisible + 1 : 0}–{rowWindow.lastVisible}{" "}
          / {rows.length}
        </span>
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
        <table className="wide-report-table participant-report">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nimi</th>
              <th>Sugu</th>
              <th>Kõrgkool</th>
              <th>Kokku</th>
              {columns.map((column) => (
                <th key={column.key}>{column.label}</th>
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
