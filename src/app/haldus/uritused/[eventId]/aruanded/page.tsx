import { and, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { ParticipantActivityTable, SchoolReportTable } from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import { publications } from "@/db/schema";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { toggleReportPublicationAction } from "./actions";

export default async function ReportsPage({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ view?: string; q?: string; page?: string }> }) {
  const { eventId } = await params; const query = await searchParams; const access = await requireEventAccess(eventId); if (access.role === "representative") notFound();
  const view = query.view === "activity-schools" || query.view === "activity-participants" ? query.view : "performance";
  const [performance, activity, publicationRows] = await Promise.all([
    getPerformanceReport(eventId), getActivityReport(eventId), getDatabase().select().from(publications).where(and(eq(publications.eventId, eventId), isNull(publications.sportId))),
  ]);
  const kind = view === "performance" ? "performance" : "activity"; const publication = publicationRows.find((item) => item.kind === kind); const search = query.q?.trim().toLocaleLowerCase("et-EE") ?? "";
  const filtered = search ? activity.participantRows.filter((row) => row.externalId.toLocaleLowerCase("et-EE").includes(search) || row.fullName.toLocaleLowerCase("et-EE").includes(search)) : activity.participantRows;
  const page = Math.max(1, Number(query.page) || 1); const pageSize = 100; const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize); const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  return <><header className="page-header"><div><span className="eyebrow">ARUANDED</span><h1>{view === "performance" ? "Kõrgkoolide paremusarvestus" : view === "activity-schools" ? "Kõrgkoolide aktiivsus" : "Individuaalne aktiivsus"}</h1><p>{view === "activity-participants" ? `${activity.participantRows.length} osalejat · ${activity.columns.length} arvestuskategooriat` : `${view === "performance" ? performance.rows.length : activity.schoolRows.length} kõrgkooli`}</p></div><div className="report-actions"><form action={toggleReportPublicationAction}><input name="eventId" type="hidden" value={eventId} /><input name="kind" type="hidden" value={kind} /><button className={publication?.state !== "hidden" ? "secondary-button" : "primary-button"} type="submit">{publication?.state !== "hidden" ? "Võta avalikust maha" : "Avalda tulemused"}</button></form><Link className="secondary-button" href={`/api/events/${eventId}/reports/${view}/xlsx`}>Excel</Link><Link className="secondary-button" href={`/api/events/${eventId}/reports/${view}/pdf`}>PDF</Link></div></header><nav className="report-tabs"><Link className={view === "performance" ? "active" : ""} href="?view=performance">Paremusarvestus</Link><Link className={view === "activity-schools" ? "active" : ""} href="?view=activity-schools">Aktiivsus – kõrgkoolid</Link><Link className={view === "activity-participants" ? "active" : ""} href="?view=activity-participants">Aktiivsus – osalejad</Link></nav>{view === "activity-participants" ? <><form className="report-search"><input name="view" type="hidden" value={view} /><input name="q" defaultValue={query.q} placeholder="Otsi ID või nime järgi" /><button className="primary-button" type="submit">Otsi</button></form><div className="report-range">Kuvatakse {(page - 1) * pageSize + (pageRows.length ? 1 : 0)}–{(page - 1) * pageSize + pageRows.length} / {filtered.length}</div><ParticipantActivityTable columns={activity.columns} rows={pageRows} highlight={search} /><div className="pagination">{page > 1 ? <Link className="secondary-button" href={`?view=${view}&q=${encodeURIComponent(query.q ?? "")}&page=${page - 1}`}>Eelmine</Link> : null}<span>{page}/{pageCount}</span>{page < pageCount ? <Link className="secondary-button" href={`?view=${view}&q=${encodeURIComponent(query.q ?? "")}&page=${page + 1}`}>Järgmine</Link> : null}</div></> : view === "activity-schools" ? <SchoolReportTable columns={activity.columns} rows={activity.schoolRows} /> : <SchoolReportTable columns={performance.columns} rows={performance.rows} />}</>;
}

