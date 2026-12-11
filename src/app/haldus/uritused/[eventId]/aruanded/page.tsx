import { notFound } from "next/navigation";
import { SchoolLogos } from "@/components/school-name";
import {
  MedalLeaderboard,
  ActivityLeaderboard,
} from "@/components/public-leaderboards";
import { rankActivityWinners } from "@/awards/service";
import { rankMedalLeaders } from "@/reports/medal-ranking";
import { getPublishedMedalFinishes } from "@/reports/medal-ranking-service";
import { AppSelect } from "@/components/app-select";
import { EventParticipantNameInput } from "@/components/event-participant-name-input";
import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { can } from "@/auth/permissions";
import { SchoolActivityRanking } from "@/components/school-activity-ranking";
import {
  ParticipantActivityTable,
  SchoolReportTable,
} from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import {
  events,
  publications,
  institutions,
  schoolCatalog,
  sports,
} from "@/db/schema";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";
import { toggleReportPublicationAction } from "./actions";
import { matchesParticipantSearch } from "@/participants/search";
import { ResultsPrintDialog } from "./results-print-dialog";

const reportTitles = {
  performance: "Kõrgkoolide tulemusarvestus",
  medals: "Enim medaleid võitnud",
  "activity-top": "Individuaalse aktiivsuse TOP",
  "activity-schools": "Kõrgkoolide osalused",
  "activity-ranking": "Kõrgkoolide aktiivsusarvestus",
  "activity-participants": "Osalejate detailvaade",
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
    query.view === "medals" ||
    query.view === "activity-top" ||
    query.view === "activity-schools" ||
    query.view === "activity-participants" ||
    query.view === "activity-ranking"
      ? query.view
      : "performance";
  const [performance, activity, publicationRows, [event], printSports] =
    await Promise.all([
      getPerformanceReport(eventId),
      getActivityReport(eventId),
      getDatabase()
        .select()
        .from(publications)
        .where(eq(publications.eventId, eventId)),
      getDatabase()
        .select({
          activityCoefficient: events.activityCoefficient,
          individualActivityTopEnabled: events.individualActivityTopEnabled,
          individualPodiumTopEnabled: events.individualPodiumTopEnabled,
          activityMinimumParticipants: events.activityMinimumParticipants,
        })
        .from(events)
        .where(eq(events.id, eventId))
        .limit(1),
      getDatabase()
        .select({ id: sports.id, name: sports.name })
        .from(sports)
        .where(eq(sports.eventId, eventId))
        .orderBy(asc(sports.displayOrder), asc(sports.name)),
    ]);
  if (
    (view === "activity-top" && !event?.individualActivityTopEnabled) ||
    (view === "medals" && !event?.individualPodiumTopEnabled)
  )
    notFound();
  const logoRows = await getDatabase()
    .select({
      name: institutions.name,
      shortName: institutions.shortName,
      id: institutions.id,
      logo: schoolCatalog.logoPath,
    })
    .from(institutions)
    .leftJoin(schoolCatalog, eq(institutions.schoolId, schoolCatalog.id))
    .where(eq(institutions.eventId, eventId));
  const logos = Object.fromEntries(
    logoRows.filter((row) => row.logo).map((row) => [row.name, row.logo!]),
  );
  const isActivity = view.startsWith("activity-");
  const isTop = view === "medals" || view === "activity-top";
  const publishedSportIds = new Set(
    publicationRows
      .filter(
        (row) => row.kind === "sport" && row.state !== "hidden" && row.sportId,
      )
      .map((row) => row.sportId!),
  );
  const finishes =
    view === "medals"
      ? await getPublishedMedalFinishes(eventId, publishedSportIds)
      : [];
  const publicActivity =
    view === "activity-top"
      ? await getActivityReport(eventId, publishedSportIds)
      : activity;
  const ranking = buildSchoolActivityRanking(
    activity.schoolRows,
    activity.participantCountBySchool,
    event?.activityMinimumParticipants ?? 0,
    event?.activityCoefficient ?? 24,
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
        logoRows.find((school) => school.id === row.institutionId)?.shortName ??
          "",
      ]),
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "et"));
  return (
    <SchoolLogos
      logos={logos}
      shortNames={Object.fromEntries(
        logoRows.map((row) => [row.name, row.shortName]),
      )}
      logoOnly
    >
      <div className="staff-report-page">
        <header className="page-header">
          <div>
            <span className="eyebrow">ÜLDTULEMUSED</span>
            <h1>{reportTitles[view]}</h1>
            {!isTop && view !== "performance" ? (
              <p>
                {view === "activity-ranking"
                  ? `${ranking.included.length} kõrgkooli arvestuses · ${ranking.outside.length} väljaspool arvestust`
                  : view === "activity-participants"
                    ? `${activity.participantRows.length} osalejat · ${activity.columns.length} arvestuskategooriat`
                    : `${activity.schoolRows.length} kõrgkooli`}
              </p>
            ) : null}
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
            <ResultsPrintDialog
              eventId={eventId}
              sports={printSports}
              view={view}
            />
          </div>
        </header>
        <nav aria-label="Üldtulemuste vaated" className="report-tabs">
          <Link href={`/haldus/uritused/${eventId}/tulemused`}>
            Spordialade tulemused
          </Link>
          <Link
            href="?view=performance"
            className={!isActivity ? "active" : ""}
            aria-current={!isActivity ? "page" : undefined}
          >
            Tulemusarvestus
          </Link>
          <Link
            href="?view=activity-ranking"
            className={isActivity ? "active" : ""}
            aria-current={isActivity ? "page" : undefined}
          >
            Aktiivsusarvestus
          </Link>
        </nav>
        <nav
          aria-label={
            isActivity ? "Aktiivsusarvestuse vaated" : "Tulemusarvestuse vaated"
          }
          className="report-tabs report-subtabs"
        >
          {(isActivity
            ? [
                ["activity-ranking", "Kõrgkoolide aktiivsusarvestus"],
                ["activity-schools", "Kõrgkoolide osalused"],
                ["activity-top", "Individuaalse aktiivsuse TOP"],
                ["activity-participants", "Osalejate detailvaade"],
              ]
            : [
                ["performance", "Kõrgkoolide tulemusarvestus"],
                ["medals", "Individuaalse Poodiumite TOP"],
              ]
          )
            .filter(
              ([key]) =>
                (key !== "activity-top" ||
                  event?.individualActivityTopEnabled) &&
                (key !== "medals" || event?.individualPodiumTopEnabled),
            )
            .map(([key, label]) => (
              <Link
                key={key}
                href={`?view=${key}`}
                className={view === key ? "active" : ""}
                aria-current={view === key ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
        </nav>
        {view === "medals" ? (
          <MedalLeaderboard
            leaders={{
              M: rankMedalLeaders(finishes, "M"),
              N: rankMedalLeaders(finishes, "N"),
            }}
          />
        ) : view === "activity-top" ? (
          <ActivityLeaderboard
            leaders={{
              M: rankActivityWinners(publicActivity.participantRows, "M", 10),
              N: rankActivityWinners(publicActivity.participantRows, "N", 10),
            }}
          />
        ) : view === "activity-ranking" ? (
          <SchoolActivityRanking
            included={ranking.included}
            showPoints={event?.activityCoefficient !== 0}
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
    </SchoolLogos>
  );
}
