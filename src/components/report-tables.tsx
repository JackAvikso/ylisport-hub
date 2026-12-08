"use client";
import { SchoolName } from "@/components/school-name";

import {
  useMemo,
  useEffect,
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
  compactSportColumns = false,
  logoOnly,
}: {
  columns: ReportColumn[];
  rows: SchoolReportRow[];
  compactSportColumns?: boolean;
  logoOnly?: boolean;
}) {
  return (
    <SchoolReportFrame>
      <table
        className={`wide-report-table school-report${compactSportColumns ? " school-report-compact" : ""}`}
        style={
          compactSportColumns
            ? undefined
            : { width: 70 + 220 + 80 + columns.length * 108 }
        }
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
              <td>
                <SchoolName name={row.institutionName} logoOnly={logoOnly} />
              </td>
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
  const topScrollRef = useRef<HTMLDivElement>(null);
  const topScrollContentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = ref.current;
    const top = topScrollRef.current;
    const content = topScrollContentRef.current;
    const table = container?.querySelector("table");
    if (!container || !top || !content || !table) return;
    const resize = () => {
      top.hidden = container.scrollWidth <= container.clientWidth;
      top.style.width = `${container.clientWidth}px`;
      content.style.width = `${container.scrollWidth}px`;
      top.scrollLeft = container.scrollLeft;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    observer.observe(table);
    resize();
    return () => observer.disconnect();
  }, []);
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
    return {
      "--participant-name-width": `${Math.max(190, longestName * 9 + 24)}px`,
      "--participant-school-width": "100px",
    } as CSSProperties;
  }, [rows]);
  const [measuredWidths, setMeasuredWidths] = useState<CSSProperties>({});
  useEffect(() => {
    let cancelled = false;
    async function measure() {
      await document.fonts.ready;
      if (cancelled || !ref.current) return;
      const cell = ref.current.querySelector(
        "tbody tr:not(.virtual-spacer) td:nth-child(2)",
      );
      if (!cell) return;
      const style = getComputedStyle(cell);
      const context = document.createElement("canvas").getContext("2d");
      if (!context) return;
      context.font =
        style.font ||
        [style.fontWeight, style.fontSize, style.fontFamily].join(" ");
      const width = (texts: string[], minimum: number) =>
        Math.ceil(
          Math.max(
            minimum,
            ...texts.map((text) => context.measureText(text).width),
          ) + 24,
        );
      setMeasuredWidths({
        "--participant-name-width":
          width(
            rows.map((row) => row.fullName),
            50,
          ) + "px",
        "--participant-school-width": "100px",
      } as CSSProperties);
    }
    void measure();
    return () => {
      cancelled = true;
    };
  }, [rows]);
  function sync() {
    const element = ref.current;
    if (!element) return;
    if (topScrollRef.current) {
      topScrollRef.current.scrollLeft = element.scrollLeft;
    }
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

  const visibleRows = rows.slice(rowWindow.start, rowWindow.end);
  const columnCount = 5 + columns.length;
  return (
    <>
      <div
        className="participant-report-top-scroll"
        ref={topScrollRef}
        role="region"
        aria-label="Tabeli horisontaalne kerimine"
        tabIndex={0}
        onScroll={(event) => {
          if (ref.current)
            ref.current.scrollLeft = event.currentTarget.scrollLeft;
        }}
      >
        <div ref={topScrollContentRef} />
      </div>
      <div className="wide-report-scroll" ref={ref} onScroll={sync}>
        <table
          className="wide-report-table participant-report"
          style={{ ...columnWidths, ...measuredWidths }}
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
                <td>
                  <SchoolName name={row.institutionName} />
                </td>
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
