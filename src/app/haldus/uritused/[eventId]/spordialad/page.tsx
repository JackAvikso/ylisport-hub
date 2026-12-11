import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { publications, sports } from "@/db/schema";
import { sportResultOptionLabel } from "@/domain/sport-result-option";
import {
  resultStatusLabels,
  visibleResultStatus,
} from "@/domain/result-workflow-status";

export default async function SportsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventStaffAccess(eventId);
  const db = getDatabase();
  const [rows, publicationRows] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder)),
    db
      .select({ sportId: publications.sportId, state: publications.state })
      .from(publications)
      .where(
        and(eq(publications.eventId, eventId), eq(publications.kind, "sport")),
      ),
  ]);
  const publicationBySport = new Map(
    publicationRows.map((publication) => [
      publication.sportId,
      publication.state,
    ]),
  );
  const canEdit = access.role === "admin" || access.role === "entrant";
  return (
    <div className="staff-workflow-page staff-sports-page">
      <header className="page-header">
        <div>
          <EventPageEyebrow current="Spordialad">ÜRITUS</EventPageEyebrow>
          <h1>Spordialad</h1>
        </div>
        {canEdit ? (
          <Link
            className="primary-button"
            href={`/haldus/uritused/${eventId}/spordialad/uus`}
          >
            Lisa spordiala
          </Link>
        ) : null}
      </header>
      <section className="data-panel">
        <div className="sport-list">
          {rows.length === 0 ? (
            <div className="empty-state">
              <h2>Spordialasid ei ole veel loodud</h2>
              <p>Loo esimene ala, et registreeringuid ja tulemusi sisestada.</p>
            </div>
          ) : (
            rows.map((sport) => {
              const status = visibleResultStatus(
                sport.resultLifecycle,
                publicationBySport.get(sport.id) ?? null,
              );
              return (
                <article className="sport-list-row" key={sport.id}>
                  <span className="sport-order">{sport.displayOrder}.</span>
                  <div>
                    <Link
                      href={`/haldus/uritused/${eventId}/spordialad/${sport.id}`}
                    >
                      <strong>{sport.name}</strong>
                    </Link>
                    <small>
                      {sport.form === "individual"
                        ? "Individuaal"
                        : `Võistkond · ${sport.teamMinSize ?? 2}–${sport.teamMaxSize} liiget`}{" "}
                      ·{" "}
                      {sport.sexMode === "mixed"
                        ? "Segaarvestus"
                        : "M/N eraldi"}{" "}
                      ·{" "}
                      {sportResultOptionLabel(
                        sport.resultType,
                        sport.timeHasSeparateStart,
                        sport.distanceUnit,
                      )}
                    </small>
                  </div>
                  <time>
                    {new Intl.DateTimeFormat("et-EE", {
                      dateStyle: "short",
                      timeStyle: "short",
                      hourCycle: "h23",
                      timeZone: "Europe/Tallinn",
                    }).format(sport.startsAt)}
                  </time>
                  <span className={`state state-${status}`}>
                    {resultStatusLabels[status]}
                  </span>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
