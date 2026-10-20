import { AppSelect } from "@/components/app-select";
import { EventParticipantNameInput } from "@/components/event-participant-name-input";
import { and, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { can } from "@/auth/permissions";
import { SchoolActivityRanking } from "@/components/school-activity-ranking";
import {
  ParticipantActivityTable,
  SchoolReportTable,
} from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";
import { toggleReportPublicationAction } from "./actions";
import { matchesParticipantSearch } from "@/participants/search";

const reportTitles = {
  performance: "Tulemusarvestus",
  "activity-schools": "Aktiivsus – kõrgkoolid",
  "activity-ranking": "Kõrgkoolide aktiivsusarvestus",
  "activity-participants": "Aktiivsus – osalejad",
} as const;

export default async function ReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    view?: string;
    q?: string;
    institution?: string;
    category?: string;
    state?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventStaffAccess(eventId);
  const view =
    query.view === "activity-schools" ||
    query.view === "activity-participants" ||
    query.view === "activity-ranking"
      ? query.view
      : "performance";
  const [performance, activity, publicationRows, [event]] = await Promise.all([
    getPerformanceReport(eventId),
    getActivityReport(eventId),
    getDatabase()
      .select()
      .from(publications)
      .where(
        and(eq(publications.eventId, eventId), isNull(publications.sportId)),
      ),
    getDatabase()
      .select({
        activityMinimumParticipants: events.activityMinimumParticipants,
      })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1),
  ]);
  const ranking = buildSchoolActivityRanking(
    activity.schoolRows,
    activity.participantCountBySchool,
    event?.activityMinimumParticipants ?? 0,
  );
  const search = query.q?.trim().toLocaleLowerCase("et-EE") ?? "";
  const selectedColumn = activity.columns.find(
    (column) => column.key === query.category,
  );
  const filtered = activity.participantRows.filter((row) => {
    if (
      search &&
      !matchesParticipantSearch(search, row.externalId, row.fullName)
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
  const schools = [
    ...new Map(
      activity.participantRows.map((row) => [
        row.institutionId,
        row.institutionName,
      ]),
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "et"));
  return (
    <div className="staff-report-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">ARUANDED</span>
          <h1>{reportTitles[view]}</h1>
          <p>
            {view === "activity-ranking"
              ? `${ranking.included.length} kõrgkooli arvestuses · ${ranking.outside.length} väljaspool arvestust`
              : view === "activity-participants"
                ? `${activity.participantRows.length} osalejat · ${activity.columns.length} arvestuskategooriat`
                : `${view === "performance" ? performance.rows.length : activity.schoolRows.length} kõrgkooli`}
          </p>
        </div>
        <div className="report-actions">
          {can(access.role, "report:publish") &&
            (
              [
                ["performance", "kõrgkoolide tulemusarvestus"],
                ["activity", "kõrgkoolide aktiivsusarvestus"],
              ] as const
            ).map(([kind, label]) => {
              const isPublished = publicationRows.some(
                (item) => item.kind === kind && item.state !== "hidden",
              );
              return (
                <form action={toggleReportPublicationAction} key={kind}>
                  <input name="eventId" type="hidden" value={eventId} />
                  <input name="kind" type="hidden" value={kind} />
                  <button
                    className={
                      isPublished ? "secondary-button" : "primary-button"
                    }
                    type="submit"
                  >
                    {isPublished
                      ? `Võta ${label} avalikust maha`
                      : `Avalda ${label}`}
                  </button>
                </form>
              );
            })}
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
      <nav aria-label="Aruannete vaated" className="report-tabs">
        <Link
          aria-current={view === "performance" ? "page" : undefined}
          className={view === "performance" ? "active" : ""}
          href="?view=performance"
        >
          {reportTitles.performance}
        </Link>
        <Link
          aria-current={view === "activity-schools" ? "page" : undefined}
          className={view === "activity-schools" ? "active" : ""}
          href="?view=activity-schools"
        >
          {reportTitles["activity-schools"]}
        </Link>
        <Link
          aria-current={view === "activity-ranking" ? "page" : undefined}
          className={view === "activity-ranking" ? "active" : ""}
          href="?view=activity-ranking"
        >
          {reportTitles["activity-ranking"]}
        </Link>
        <Link
          aria-current={view === "activity-participants" ? "page" : undefined}
          className={view === "activity-participants" ? "active" : ""}
          href="?view=activity-participants"
        >
          {reportTitles["activity-participants"]}
        </Link>
      </nav>
      {view === "activity-ranking" ? (
        <SchoolActivityRanking
          included={ranking.included}
          minimumParticipants={event?.activityMinimumParticipants ?? 0}
          outside={ranking.outside}
        />
      ) : view === "activity-participants" ? (
        <>
          <form className="report-search activity-filter-form">
            <input name="view" type="hidden" value={view} />
            <EventParticipantNameInput
              eventId={eventId}
              name="q"
              defaultValue={query.q}
              placeholder="Otsi ID või nime järgi"
            />
            <AppSelect
              name="institution"
              defaultValue={query.institution ?? ""}
            >
              <option value="">Kõik kõrgkoolid</option>
              {schools.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </AppSelect>
            <AppSelect name="category" defaultValue={query.category ?? ""}>
              <option value="">Kõik alad</option>
              {activity.columns.map((column) => (
                <option key={column.key} value={column.key}>
                  {column.label}
                </option>
              ))}
            </AppSelect>
            <AppSelect name="state" defaultValue={query.state ?? ""}>
              <option value="">Kõik olekud</option>
              <option value="participated">Osales</option>
              <option value="dsq">DSQ</option>
              <option value="dns">DNS</option>
              <option value="none">Ei osalenud</option>
            </AppSelect>
            <button className="primary-button" type="submit">
              Filtreeri
            </button>
          </form>
          <div className="report-range">
            Filtrile vastab {filtered.length} osalejat. Kõik read on samas
            keritavas vaates.
          </div>
          <ParticipantActivityTable
            columns={activity.columns}
            rows={filtered}
            highlight={search}
          />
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
    </div>
  );
}
