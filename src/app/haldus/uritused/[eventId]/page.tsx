import { parseEstonianDateTimeLocal } from "@/domain/datetime";
import { and, count, eq, gt, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  entries,
  events,
  lodgingSettings,
  participants,
  registrationLimits,
  sports,
} from "@/db/schema";
import { registrationDeadline } from "@/domain/sport";
import { getRepresentativeDashboard } from "@/representatives/dashboard";
import { EventScheduleSidebar } from "@/components/event-schedule-sidebar";
import { EventOverviewHeading } from "@/components/event-overview-heading";
import { EventManagementOverview } from "@/components/event-management-overview";
import {
  RepresentativeDeadlines,
  type RepresentativeDeadlineRow,
} from "./representative-deadlines";
import { saveOrganizerAnnouncement } from "./organizer-announcement-actions";

function formatRepresentativeDeadline(
  value: Date,
  timeZone = "Europe/Tallinn",
  includeTime = true,
) {
  return new Intl.DateTimeFormat("et-EE", {
    dateStyle: "medium",
    timeStyle: includeTime ? "short" : undefined,
    hourCycle: "h23",
    timeZone,
  }).format(value);
}

function getRenderTimestamp() {
  return Date.now();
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
  const averageParticipation =
    representativeDashboard && representativeDashboard.participantCount > 0
      ? new Intl.NumberFormat("et-EE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(
          representativeDashboard.participationCount /
            representativeDashboard.participantCount,
        )
      : "—";
  const roomsComplete = Boolean(
    representativeDashboard &&
    representativeDashboard.assignedRooms > 0 &&
    representativeDashboard.roomsWithGuests >=
      representativeDashboard.assignedRooms,
  );
  const hasAssignedRooms = Boolean(representativeDashboard?.assignedRooms);
  const [lodgingDeadline] = hasAssignedRooms
    ? await db
        .select({
          date: lodgingSettings.representativeDeadline,
          time: lodgingSettings.representativeDeadlineTime,
        })
        .from(lodgingSettings)
        .where(eq(lodgingSettings.eventId, eventId))
    : [];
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
    .sort(
      (a, b) =>
        a.deadline.getTime() - b.deadline.getTime() ||
        a.displayOrder - b.displayOrder ||
        a.name.localeCompare(b.name, "et"),
    );

  const deadlineRows: RepresentativeDeadlineRow[] = representativeDeadlines.map(
    (sport) => ({
      href: `/haldus/uritused/${eventId}/registreerimine/${sport.id}`,
      title: sport.name,
      progress: {
        label: `${sport.form === "team" ? "Registreeritud võistkondi" : "Registreeritud osalejaid"} ${sport.used}/${sport.maximum}`,
        complete: sport.used >= sport.maximum,
      },
      deadline: {
        cutoff: sport.deadline.getTime(),
        dateTime: sport.deadline.toISOString(),
        label: formatRepresentativeDeadline(sport.deadline),
      },
    }),
  );
  if (representativeDashboard && hasAssignedRooms) {
    const date = lodgingDeadline?.date;
    const time = lodgingDeadline?.time;
    deadlineRows.unshift({
      href: `/haldus/uritused/${eventId}/majutus`,
      title: "Ööbijate lisamine",
      className: "representative-deadline-lodging",
      progress: {
        label: `Täidetud ${representativeDashboard.roomsWithGuests}/${representativeDashboard.assignedRooms}`,
        complete: roomsComplete,
      },
      deadline: date
        ? {
            cutoff:
              parseEstonianDateTimeLocal(
                `${date}T${time?.slice(0, 5) ?? "23:59"}`,
              ).getTime() + (time ? 0 : 60_000),
            dateTime: time ? `${date}T${time}` : date,
            label: formatRepresentativeDeadline(
              new Date(`${date}T${time ?? "00:00:00"}Z`),
              "UTC",
              Boolean(time),
            ),
          }
        : undefined,
    });
  }
  const valuableParticipantDeadline = event.valuableParticipantDeadline;
  if (
    representativeDashboard &&
    event.allowValuableParticipant &&
    (valuableParticipantDeadline || !representativeDashboard.mvpName)
  ) {
    const hasSelection = Boolean(representativeDashboard.mvpName);
    deadlineRows.push({
      href: `/haldus/uritused/${eventId}/vaartuslik-osaleja`,
      title: "Väärtuslik osaleja",
      className: valuableParticipantDeadline
        ? undefined
        : "representative-deadline-mvp",
      progress: {
        label: hasSelection ? "Valitud" : "Valimata",
        complete: hasSelection,
      },
      deadline: valuableParticipantDeadline
        ? {
            cutoff: valuableParticipantDeadline.getTime(),
            dateTime: valuableParticipantDeadline.toISOString(),
            label: formatRepresentativeDeadline(valuableParticipantDeadline),
          }
        : undefined,
    });
  }
  deadlineRows.sort(
    (a, b) =>
      (a.deadline?.cutoff ?? Infinity) - (b.deadline?.cutoff ?? Infinity),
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

  let staffManagementData: {
    participantCount: number;
    sportCount: number;
    unfinishedResultCount: number;
    deadlines: {
      href: string;
      title: string;
      dateTime: string;
      label: string;
    }[];
  } | null = null;
  if (access.role !== "representative") {
    const [participantTotal, managementSports, lodgingDeadline] =
      await Promise.all([
        db
          .select({ total: count() })
          .from(participants)
          .where(eq(participants.eventId, eventId))
          .then(([row]) => row?.total ?? 0),
        db
          .select({
            id: sports.id,
            name: sports.name,
            startsAt: sports.startsAt,
            registrationDeadlineMinutes: sports.registrationDeadlineMinutes,
            registrationPaused: sports.registrationPaused,
            resultLifecycle: sports.resultLifecycle,
          })
          .from(sports)
          .where(eq(sports.eventId, eventId)),
        event.lodgingEnabled
          ? db
              .select({
                date: lodgingSettings.representativeDeadline,
                time: lodgingSettings.representativeDeadlineTime,
              })
              .from(lodgingSettings)
              .where(eq(lodgingSettings.eventId, eventId))
              .then(([row]) => row ?? null)
          : Promise.resolve(null),
      ]);
    const now = getRenderTimestamp();
    const deadlines = managementSports
      .filter((sport) => !sport.registrationPaused)
      .map((sport) => ({
        href: `/haldus/uritused/${eventId}/registreerimine/${sport.id}`,
        title: `Registreerimine sulgub · ${sport.name}`,
        deadline: registrationDeadline(
          sport.startsAt,
          sport.registrationDeadlineMinutes,
        ),
      }))
      .filter((item) => item.deadline.getTime() > now)
      .map((item) => ({
        href: item.href,
        title: item.title,
        dateTime: item.deadline.toISOString(),
        label: formatRepresentativeDeadline(item.deadline),
        cutoff: item.deadline.getTime(),
      }));
    const valuableDeadline = event.valuableParticipantDeadline;
    if (
      event.allowValuableParticipant &&
      valuableDeadline &&
      valuableDeadline.getTime() > now
    ) {
      deadlines.push({
        href: `/haldus/uritused/${eventId}/vaartuslik-osaleja`,
        title: "Väärtusliku osaleja valimine",
        dateTime: valuableDeadline.toISOString(),
        label: formatRepresentativeDeadline(valuableDeadline),
        cutoff: valuableDeadline.getTime(),
      });
    }
    const lodgingDate = lodgingDeadline?.date;
    if (lodgingDate) {
      const localDeadline = parseEstonianDateTimeLocal(
        `${lodgingDate}T${lodgingDeadline.time?.slice(0, 5) ?? "23:59"}`,
      );
      if (localDeadline.getTime() > now) {
        deadlines.push({
          href: `/haldus/uritused/${eventId}/majutus`,
          title: "Majutuse tähtaeg",
          dateTime: localDeadline.toISOString(),
          label: formatRepresentativeDeadline(localDeadline),
          cutoff: localDeadline.getTime(),
        });
      }
    }
    deadlines.sort((a, b) => a.cutoff - b.cutoff);
    staffManagementData = {
      participantCount: participantTotal,
      sportCount: managementSports.length,
      unfinishedResultCount: managementSports.filter(
        (sport) => sport.resultLifecycle !== "final",
      ).length,
      deadlines: deadlines.slice(0, 6),
    };
  }

  return (
    <>
      {staffManagementData ? (
        <EventManagementOverview
          event={event}
          isAdmin={access.role === "admin"}
          isAwarder={access.role === "awarder"}
          participantCount={staffManagementData.participantCount}
          sportCount={staffManagementData.sportCount}
          unfinishedResultCount={staffManagementData.unfinishedResultCount}
          deadlines={staffManagementData.deadlines}
          announcementAction={
            access.role === "admin"
              ? saveOrganizerAnnouncement.bind(null, eventId)
              : undefined
          }
        />
      ) : (
        <EventOverviewHeading
          event={event}
          representative
          institutionName={representativeDashboard?.institutionName}
        />
      )}
      {access.role === "representative" ? (
        representativeDashboard ? (
          <section
            className="representative-dashboard"
            aria-label="Kõrgkooli ülevaade"
          >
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
                <small>
                  Osaleja kohta{" "}
                  <strong className="representative-dashboard-average">
                    {averageParticipation}
                  </strong>
                </small>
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
      {representativeDashboard ? (
        <RepresentativeDeadlines
          rows={deadlineRows}
          initialNow={representativeDashboard.scheduleAsOf}
        />
      ) : null}
    </>
  );
}
