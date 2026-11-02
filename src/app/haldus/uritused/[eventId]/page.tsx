import Link from "next/link";
import Image from "next/image";
import { and, count, countDistinct, eq, gt, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  events,
  participants,
  publications,
  registrationLimits,
  results,
  sports,
} from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";
import { visibleResultStatus } from "@/domain/result-workflow-status";
import { getRepresentativeDashboard } from "@/representatives/dashboard";
import { SportStatistics } from "./sport-statistics";

function registrationIsBeforeDeadline(startsAt: Date, deadlineMinutes: number) {
  return registrationDeadline(startsAt, deadlineMinutes).getTime() > Date.now();
}

export default async function EventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();
  const representativeDashboard =
    access.role === "representative"
      ? await getRepresentativeDashboard(eventId, access.user.id)
      : null;
  const roomsComplete = Boolean(
    representativeDashboard &&
    representativeDashboard.assignedRooms > 0 &&
    representativeDashboard.roomsWithGuests >=
      representativeDashboard.assignedRooms,
  );
  const hasUnfilledRooms = Boolean(
    representativeDashboard &&
    representativeDashboard.assignedRooms > 0 &&
    !roomsComplete,
  );
  const teamsComplete = Boolean(
    representativeDashboard &&
    representativeDashboard.teamSlots > 0 &&
    representativeDashboard.registeredTeams >=
      representativeDashboard.teamSlots,
  );
  const representativeRegistrationSports = representativeDashboard
    ? await db
        .select({
          id: sports.id,
          name: sports.name,
          startsAt: sports.startsAt,
          registrationDeadlineMinutes: sports.registrationDeadlineMinutes,
          displayOrder: sports.displayOrder,
          form: sports.form,
          maximumEntries: registrationLimits.maximumEntries,
        })
        .from(sports)
        .innerJoin(
          registrationLimits,
          eq(registrationLimits.sportId, sports.id),
        )
        .where(
          and(
            eq(sports.eventId, eventId),
            eq(sports.openToRepresentatives, true),
            eq(
              registrationLimits.institutionId,
              representativeDashboard.institutionId,
            ),
            gt(registrationLimits.maximumEntries, 0),
          ),
        )
    : [];
  const maximumBySport = new Map<string, number>();
  for (const sport of representativeRegistrationSports) {
    maximumBySport.set(
      sport.id,
      (maximumBySport.get(sport.id) ?? 0) + sport.maximumEntries,
    );
  }
  const representativeEntryCounts =
    representativeDashboard && representativeRegistrationSports.length
      ? await db
          .select({ sportId: entries.sportId, total: count() })
          .from(entries)
          .where(
            and(
              eq(
                entries.representedInstitutionId,
                representativeDashboard.institutionId,
              ),
              eq(entries.status, "registered"),
              inArray(entries.sportId, [...maximumBySport.keys()]),
            ),
          )
          .groupBy(entries.sportId)
      : [];
  const entriesBySport = new Map(
    representativeEntryCounts.map((row) => [row.sportId, row.total]),
  );
  const representativeDeadlines = [
    ...new Map(
      representativeRegistrationSports.map((sport) => [sport.id, sport]),
    ).values(),
  ]
    .map((sport) => ({
      ...sport,
      used: entriesBySport.get(sport.id) ?? 0,
      maximum: maximumBySport.get(sport.id) ?? 0,
      deadline: registrationDeadline(
        sport.startsAt,
        sport.registrationDeadlineMinutes,
      ),
    }))
    .filter((sport) => sport.used < sport.maximum)
    .sort(
      (a, b) =>
        a.deadline.getTime() - b.deadline.getTime() ||
        a.displayOrder - b.displayOrder ||
        a.name.localeCompare(b.name, "et"),
    );

  const staffStatistics =
    access.role === "representative"
      ? null
      : await Promise.all([
          db
            .select({ total: count() })
            .from(participants)
            .where(eq(participants.eventId, eventId)),
          db
            .select({
              participantId: entryMembers.participantId,
              sportId: sports.id,
            })
            .from(entryMembers)
            .innerJoin(entries, eq(entries.id, entryMembers.entryId))
            .innerJoin(sports, eq(sports.id, entries.sportId))
            .innerJoin(
              participants,
              eq(participants.id, entryMembers.participantId),
            )
            .innerJoin(results, eq(results.entryId, entries.id))
            .innerJoin(
              publications,
              and(
                eq(publications.sportId, sports.id),
                eq(publications.kind, "sport"),
              ),
            )
            .where(
              and(
                eq(sports.eventId, eventId),
                eq(participants.eventId, eventId),
                eq(publications.eventId, eventId),
                eq(entries.status, "registered"),
                inArray(results.status, ["valid", "dsq", "dns"]),
                inArray(publications.state, ["preliminary", "final"]),
              ),
            ),
          db
            .select({
              id: sports.id,
              name: sports.name,
              displayOrder: sports.displayOrder,
              startsAt: sports.startsAt,
              openToRepresentatives: sports.openToRepresentatives,
              registrationPaused: sports.registrationPaused,
              registrationDeadlineMinutes: sports.registrationDeadlineMinutes,
              resultLifecycle: sports.resultLifecycle,
            })
            .from(sports)
            .where(eq(sports.eventId, eventId))
            .orderBy(sports.displayOrder, sports.name),
          db
            .select({
              sportId: publications.sportId,
              state: publications.state,
            })
            .from(publications)
            .where(
              and(
                eq(publications.eventId, eventId),
                eq(publications.kind, "sport"),
              ),
            ),
          db
            .select({
              sportId: entries.sportId,
              participantCount: countDistinct(entryMembers.participantId),
            })
            .from(entries)
            .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
            .innerJoin(sports, eq(sports.id, entries.sportId))
            .where(
              and(
                eq(sports.eventId, eventId),
                eq(entries.status, "registered"),
              ),
            )
            .groupBy(entries.sportId),
        ]);
  const publicationStateBySport = new Map(
    staffStatistics?.[3]
      .filter((publication) => publication.sportId !== null)
      .map((publication) => [publication.sportId, publication.state]),
  );
  const participantCountBySport = new Map(
    staffStatistics?.[4].map((row) => [row.sportId, row.participantCount]),
  );
  const staffStats = staffStatistics
    ? {
        participantCount: staffStatistics[0][0]?.total ?? 0,
        completedParticipationCount: new Set(
          staffStatistics[1].map(
            (row) => `${row.participantId}:${row.sportId}`,
          ),
        ).size,
        sportCount: staffStatistics[2].length,
        registrationOpenCount: staffStatistics[2].filter(
          (sport) =>
            event.status === "active" &&
            event.representativeRegistrationOpen &&
            sport.openToRepresentatives &&
            !sport.registrationPaused &&
            registrationIsBeforeDeadline(
              sport.startsAt,
              sport.registrationDeadlineMinutes,
            ),
        ).length,
        inProgressCount: staffStatistics[2].filter(
          (sport) =>
            visibleResultStatus(
              sport.resultLifecycle,
              publicationStateBySport.get(sport.id) ?? null,
            ) === "in-progress",
        ).length,
        preliminaryCount: staffStatistics[2].filter((sport) =>
          ["preliminary", "final"].includes(
            publicationStateBySport.get(sport.id) ?? "hidden",
          ),
        ).length,
        finalCount: staffStatistics[2].filter(
          (sport) => sport.resultLifecycle === "final",
        ).length,
        preliminaryOnlyCount: staffStatistics[2].filter(
          (sport) => publicationStateBySport.get(sport.id) === "preliminary",
        ).length,
      }
    : null;

  return (
    <>
      <header className="page-header">
        <div className="event-overview-heading">
          {event.logoPath ? (
            <Image
              alt={`${event.name} logo`}
              className="event-overview-logo"
              height={96}
              src={event.logoPath}
              unoptimized
              width={96}
            />
          ) : null}
          <div>
            <span className="eyebrow">
              {access.role === "representative" ? "MINU KÕRGKOOL" : "ÜRITUS"}
            </span>
            <h1>
              {access.role === "representative" ? "Ülevaade" : event.name}
            </h1>
          </div>
        </div>
        {access.role !== "representative" || event.status !== "active" ? (
          <span className={`state state-${event.status}`}>
            {event.status === "draft"
              ? "Ettevalmistamisel"
              : event.status === "active"
                ? "Aktiivne"
                : "Lõpetatud"}
          </span>
        ) : null}
      </header>
      {access.role === "representative" ? (
        representativeDashboard ? (
          <section
            className="representative-dashboard"
            aria-label="Kõrgkooli ülevaade"
          >
            <div className="representative-dashboard-heading">
              <span className="eyebrow">MINU KÕRGKOOL</span>
              <h2>{representativeDashboard.institutionName}</h2>
            </div>
            <div className="representative-dashboard-grid">
              <div className="representative-dashboard-priority">
                <div
                  className={`representative-dashboard-card representative-dashboard-card-progress ${roomsComplete ? "is-complete" : "is-pending"}`}
                >
                  <span>Täidetud toad</span>
                  <strong>
                    {representativeDashboard.roomsWithGuests} /{" "}
                    {representativeDashboard.assignedRooms}
                  </strong>
                </div>
                <div
                  className={`representative-dashboard-card representative-dashboard-card-progress ${teamsComplete ? "is-complete" : "is-pending"}`}
                >
                  <span>Registreeritud võistkondi</span>
                  <strong>
                    {representativeDashboard.registeredTeams} /{" "}
                    {representativeDashboard.teamSlots}
                  </strong>
                </div>
              </div>
              <div className="representative-dashboard-secondary">
                <div className="representative-dashboard-card">
                  <span>Osalejaid nimekirjas</span>
                  <strong>{representativeDashboard.participantCount}</strong>
                  <small>
                    Siin on ka korraldusmeeskonna liikmed sinu kõrgkoolist.
                  </small>
                </div>
                <div className="representative-dashboard-card">
                  <span>Sooritatud osalusi</span>
                  <strong>{representativeDashboard.participationCount}</strong>
                </div>
                <div
                  className={`representative-dashboard-card representative-dashboard-card-mvp ${representativeDashboard.mvpName ? "is-complete" : "is-pending"}`}
                >
                  <span>Väärtuslik osaleja</span>
                  <strong className="representative-dashboard-name">
                    {representativeDashboard.mvpName ?? "Valimata"}
                  </strong>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <p className="data-panel empty-state">
            Sinu kasutajale ei ole selle ürituse kõrgkooli määratud.
          </p>
        )
      ) : null}
      {access.role === "representative" && representativeDashboard ? (
        <section
          className="representative-deadlines"
          aria-labelledby="representative-deadlines-title"
        >
          <div className="representative-deadlines-heading">
            <span className="eyebrow">REGISTREERIMINE</span>
            <h2 id="representative-deadlines-title">Tähtajad</h2>
          </div>
          {hasUnfilledRooms ||
          representativeDeadlines.length ||
          !representativeDashboard.mvpName ? (
            <ol className="representative-deadlines-list">
              {hasUnfilledRooms ? (
                <li className="representative-deadline-lodging">
                  <Link href={`/haldus/uritused/${eventId}/majutus`}>
                    <strong>Ööbijate lisamine</strong>
                    <span
                      className={`representative-deadline-count ${representativeDashboard.roomsWithGuests > 0 ? "is-partial" : "is-empty"}`}
                    >
                      Täidetud {representativeDashboard.roomsWithGuests}/
                      {representativeDashboard.assignedRooms}
                    </span>
                    <span>Täida ööbijate nimed</span>
                  </Link>
                </li>
              ) : null}
              {representativeDeadlines.map((sport) => (
                <li key={sport.id}>
                  <Link
                    href={`/haldus/uritused/${eventId}/registreerimine/${sport.id}`}
                  >
                    <strong>{sport.name}</strong>
                    <span
                      className={`representative-deadline-count ${sport.used >= sport.maximum ? "is-complete" : sport.used > 0 ? "is-partial" : "is-empty"}`}
                    >
                      {sport.form === "team" ? "Võistkondi" : "Osalejaid"}{" "}
                      {sport.used}/{sport.maximum}
                    </span>
                    <span>
                      {new Intl.DateTimeFormat("et-EE", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        hourCycle: "h23",
                        timeZone: "Europe/Tallinn",
                      }).format(sport.deadline)}
                    </span>
                  </Link>
                </li>
              ))}
              {!representativeDashboard.mvpName ? (
                <li className="representative-deadline-mvp">
                  <Link href={`/haldus/uritused/${eventId}/vaartuslik-osaleja`}>
                    <strong>Väärtuslik osaleja</strong>
                    <span>Valimata</span>
                  </Link>
                </li>
              ) : null}
            </ol>
          ) : (
            <p className="empty-state">Tähtaja ootel tegevusi ei ole.</p>
          )}
        </section>
      ) : null}
      {staffStats ? (
        <section
          className="event-statistics"
          aria-label="Ürituse üldstatistika"
        >
          <div className="event-stat-grid">
            <article className="event-stat-card">
              <span>Osalejaid nimekirjas</span>
              <strong>{staffStats.participantCount}</strong>
            </article>
            <article className="event-stat-card">
              <span>Sooritatud osalusi</span>
              <strong>{staffStats.completedParticipationCount}</strong>
            </article>
          </div>
          <div className="event-stat-grid">
            {[
              { label: "Spordialasid kokku", value: staffStats.sportCount },
              {
                label: "Registreerimiseks avatud",
                value: staffStats.registrationOpenCount,
              },
              {
                label: "Sisestamine pooleli",
                value: staffStats.inProgressCount,
              },
              {
                label: "Esialgsed tulemused",
                value: staffStats.preliminaryOnlyCount,
              },
              {
                label: "Lõplikud tulemused",
                value: `${staffStats.finalCount}/${staffStats.sportCount}`,
              },
            ].map(({ label, value }) => (
              <article className="event-stat-card" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          <div className="event-overview-progress">
            {[
              {
                label: "Esialgsed tulemused avaldatud",
                count: staffStats.preliminaryCount,
              },
              {
                label: "Lõplikud tulemused kinnitatud",
                count: staffStats.finalCount,
              },
            ].map(({ label, count }) => {
              const percentage = staffStats.sportCount
                ? Math.round((count / staffStats.sportCount) * 100)
                : 0;
              return (
                <article className="event-overview-progress-card" key={label}>
                  <div className="event-overview-progress-heading">
                    <h2>{label}</h2>
                    <strong>{percentage}%</strong>
                  </div>
                  <div
                    aria-label={label}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={percentage}
                    className={`event-overview-progress-track ${percentage === 100 ? "is-complete" : percentage > 0 ? "is-partial" : "is-empty"}`}
                    role="progressbar"
                  >
                    <span style={{ width: `${percentage}%` }} />
                  </div>
                  <p>
                    {count}/{staffStats.sportCount} spordiala
                  </p>
                </article>
              );
            })}
          </div>
          <SportStatistics
            sports={(staffStatistics?.[2] ?? []).map((sport) => ({
              displayOrder: sport.displayOrder,
              id: sport.id,
              name: sport.name,
              participantCount: participantCountBySport.get(sport.id) ?? 0,
              resultLifecycle: sport.resultLifecycle,
              publicationState:
                publicationStateBySport.get(sport.id) ?? "hidden",
            }))}
          />
        </section>
      ) : null}
    </>
  );
}
