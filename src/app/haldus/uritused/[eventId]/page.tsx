import Link from "next/link";
import { and, count, eq, gt, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { entries, events, registrationLimits, sports } from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";
import { getRepresentativeDashboard } from "@/representatives/dashboard";
import { EventScheduleSidebar } from "@/components/event-schedule-sidebar";
import { EventOverviewHeading } from "@/components/event-overview-heading";
import { SharedEventOverview } from "@/components/shared-event-overview";
import { getSharedEventOverview } from "@/reports/shared-event-overview";
import { saveOrganizerAnnouncement } from "./organizer-announcement-actions";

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

  const representativeSchedule = representativeDashboard
    ? await db
        .select({
          id: sports.id,
          name: sports.name,
          startsAt: sports.startsAt,
          endsAt: sports.endsAt,
        })
        .from(sports)
        .where(eq(sports.eventId, eventId))
    : [];

  const staffOverview =
    access.role === "representative"
      ? null
      : await getSharedEventOverview(event);

  return (
    <>
      {staffOverview ? (
        <SharedEventOverview
          event={event}
          overview={staffOverview}
          announcementAction={
            access.role === "admin"
              ? saveOrganizerAnnouncement.bind(null, eventId)
              : undefined
          }
        />
      ) : (
        <EventOverviewHeading event={event} representative />
      )}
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
              {event.lodgingEnabled ? (
                <div
                  className={`representative-dashboard-card representative-dashboard-card-progress ${roomsComplete ? "is-complete" : "is-pending"}`}
                >
                  <span>Täidetud toad</span>
                  <strong>
                    {representativeDashboard.roomsWithGuests} /{" "}
                    {representativeDashboard.assignedRooms}
                  </strong>
                </div>
              ) : null}
              <div
                className={`representative-dashboard-card representative-dashboard-card-progress ${teamsComplete ? "is-complete" : "is-pending"}`}
              >
                <span>Registreeritud võistkondi</span>
                <strong>
                  {representativeDashboard.registeredTeams} /{" "}
                  {representativeDashboard.teamSlots}
                </strong>
              </div>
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
            </div>
            <div className="representative-event-schedule">
              <EventScheduleSidebar
                initialNow={representativeDashboard.scheduleAsOf}
                sports={representativeSchedule.map((sport) => ({
                  id: sport.id,
                  name: sport.name,
                  startsAt: sport.startsAt.getTime(),
                  endsAt: sport.endsAt?.getTime() ?? null,
                }))}
              />
            </div>
            {event.allowValuableParticipant ? (
              <div
                className={`representative-dashboard-card representative-dashboard-card-mvp ${representativeDashboard.mvpName ? "is-complete" : "is-pending"}`}
              >
                <span>Väärtuslik osaleja</span>
                <strong className="representative-dashboard-name">
                  {representativeDashboard.mvpName ?? "Valimata"}
                </strong>
              </div>
            ) : null}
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
          (event.allowValuableParticipant &&
            !representativeDashboard.mvpName) ? (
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
                      {sport.form === "team"
                        ? "Registreeritud võistkondi"
                        : "Registreeritud osalejaid"}{" "}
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
              {event.allowValuableParticipant &&
              !representativeDashboard.mvpName ? (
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
    </>
  );
}
