import { and, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import {
  ParticipantActivityTable,
  SchoolReportTable,
} from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import { publications } from "@/db/schema";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { toggleReportPublicationAction } from "./actions";

export default async function ReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    view?: string;
    q?: string;
    page?: string;
    institution?: string;
    category?: string;
    state?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventAccess(eventId);
  if (access.role === "representative") notFound();
  const view =
    query.view === "activity-schools" || query.view === "activity-participants"
      ? query.view
      : "performance";
  const [performance, activity, publicationRows] = await Promise.all([
    getPerformanceReport(eventId),
    getActivityReport(eventId),
    getDatabase()
      .select()
      .from(publications)
      .where(
        and(eq(publications.eventId, eventId), isNull(publications.sportId)),
      ),
  ]);
  const kind = view === "performance" ? "performance" : "activity";
  const publication = publicationRows.find((item) => item.kind === kind);
  const search = query.q?.trim().toLocaleLowerCase("et-EE") ?? "";
  const selectedColumn = activity.columns.find(
    (column) => column.key === query.category,
  );
  const filtered = activity.participantRows.filter((row) => {
    if (
      search &&
      !row.externalId.toLocaleLowerCase("et-EE").includes(search) &&
      !row.fullName.toLocaleLowerCase("et-EE").includes(search)
    )
      return false;
    if (query.institution && row.institutionId !== query.institution)
      return false;
    if (selectedColumn && query.state) {
      const value = row.cells[selectedColumn.key];
      if (query.state === "participated" && value !== "1") return false;
      if (query.state === "dsq" && value !== "DSQ") return false;
      if (query.state === "dns" && value !== "DNS") return false;
      if (query.state === "none" && value != null) return false;
    }
    return true;
  });
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = 100;
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const schools = [
    ...new Map(
      activity.participantRows.map((row) => [
        row.institutionId,
        row.institutionName,
      ]),
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "et"));
  const pageQuery = new URLSearchParams({
    view,
    ...(query.q ? { q: query.q } : {}),
    ...(query.institution ? { institution: query.institution } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.state ? { state: query.state } : {}),
  });
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ARUANDED</span>
          <h1>
            {view === "performance"
              ? "Kõrgkoolide paremusarvestus"
              : view === "activity-schools"
                ? "Kõrgkoolide aktiivsus"
                : "Individuaalne aktiivsus"}
          </h1>
          <p>
            {view === "activity-participants"
              ? `${activity.participantRows.length} osalejat · ${activity.columns.length} arvestuskategooriat`
              : `${view === "performance" ? performance.rows.length : activity.schoolRows.length} kõrgkooli`}
          </p>
        </div>
        <div className="report-actions">
          <form action={toggleReportPublicationAction}>
            <input name="eventId" type="hidden" value={eventId} />
            <input name="kind" type="hidden" value={kind} />
            <button
              className={
                publication?.state !== "hidden"
                  ? "secondary-button"
                  : "primary-button"
              }
              type="submit"
            >
              {publication?.state !== "hidden"
                ? "Võta avalikust maha"
                : "Avalda tulemused"}
            </button>
          </form>
          <Link
            className="secondary-button"
            href={`/api/events/${eventId}/reports/${view}/xlsx`}
          >
            Excel
          </Link>
          <Link
            className="secondary-button"
            href={`/api/events/${eventId}/reports/${view}/pdf`}
          >
            PDF
          </Link>
        </div>
      </header>
      <nav className="report-tabs">
        <Link
          className={view === "performance" ? "active" : ""}
          href="?view=performance"
        >
          Paremusarvestus
        </Link>
        <Link
          className={view === "activity-schools" ? "active" : ""}
          href="?view=activity-schools"
        >
          Aktiivsus – kõrgkoolid
        </Link>
        <Link
          className={view === "activity-participants" ? "active" : ""}
          href="?view=activity-participants"
        >
          Aktiivsus – osalejad
        </Link>
      </nav>
      {view === "activity-participants" ? (
        <>
          <form className="report-search activity-filter-form">
            <input name="view" type="hidden" value={view} />
            <input
              name="q"
              defaultValue={query.q}
              placeholder="Otsi ID või nime järgi"
            />
            <select name="institution" defaultValue={query.institution ?? ""}>
              <option value="">Kõik kõrgkoolid</option>
              {schools.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <select name="category" defaultValue={query.category ?? ""}>
              <option value="">Kõik alad</option>
              {activity.columns.map((column) => (
                <option key={column.key} value={column.key}>
                  {column.label}
                </option>
              ))}
            </select>
            <select name="state" defaultValue={query.state ?? ""}>
              <option value="">Kõik olekud</option>
              <option value="participated">Osales</option>
              <option value="dsq">DSQ</option>
              <option value="dns">DNS</option>
              <option value="none">Ei osalenud</option>
            </select>
            <button className="primary-button" type="submit">
              Filtreeri
            </button>
          </form>
          <div className="report-range">
            Kuvatakse {(page - 1) * pageSize + (pageRows.length ? 1 : 0)}–
            {(page - 1) * pageSize + pageRows.length} / {filtered.length}
          </div>
          <ParticipantActivityTable
            columns={activity.columns}
            rows={pageRows}
            highlight={search}
          />
          <div className="pagination">
            {page > 1 ? (
              <Link
                className="secondary-button"
                href={`?${pageQuery.toString()}&page=${page - 1}`}
              >
                Eelmine
              </Link>
            ) : null}
            <span>
              {page}/{pageCount}
            </span>
            {page < pageCount ? (
              <Link
                className="secondary-button"
                href={`?${pageQuery.toString()}&page=${page + 1}`}
              >
                Järgmine
              </Link>
            ) : null}
          </div>
        </>
      ) : view === "activity-schools" ? (
        <SchoolReportTable
          columns={activity.columns}
          rows={activity.schoolRows}
        />
      ) : (
        <SchoolReportTable
          columns={performance.columns}
          rows={performance.rows}
        />
      )}
    </>
  );
}
