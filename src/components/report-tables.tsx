import type { ParticipantActivityRow, ReportColumn, SchoolReportRow } from "@/reports/service";

export function SchoolReportTable({ columns, rows }: { columns: ReportColumn[]; rows: SchoolReportRow[] }) {
  return <div className="wide-report-scroll"><table className="wide-report-table school-report"><thead><tr><th>Koht</th><th>Kõrgkool</th><th>Kokku</th>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.institutionId}><td>{row.place}</td><td>{row.institutionName}</td><td><strong>{row.total}</strong></td>{columns.map((column) => <td key={column.key}>{row.cells[column.key] ?? ""}</td>)}</tr>)}</tbody></table></div>;
}

export function ParticipantActivityTable({ columns, rows, highlight }: { columns: ReportColumn[]; rows: ParticipantActivityRow[]; highlight?: string }) {
  return <div className="wide-report-scroll"><table className="wide-report-table participant-report"><thead><tr><th>ID</th><th>Nimi</th><th>Sugu</th><th>Kõrgkool</th><th>Kokku</th>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className={highlight && (row.externalId.toLocaleLowerCase("et-EE").includes(highlight) || row.fullName.toLocaleLowerCase("et-EE").includes(highlight)) ? "highlighted" : ""} key={row.participantId}><td>{row.externalId}</td><td>{row.fullName}</td><td>{row.sex}</td><td>{row.institutionName}</td><td><strong>{row.total}</strong></td>{columns.map((column) => <td key={column.key}>{row.cells[column.key] ?? ""}</td>)}</tr>)}</tbody></table></div>;
}

