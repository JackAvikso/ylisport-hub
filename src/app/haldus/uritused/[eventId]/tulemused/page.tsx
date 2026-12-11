import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { and, asc, eq, gt } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { publicSportState } from "@/results/public-sport-state";
import { publications, sportLocks, sports, users } from "@/db/schema";
import { sportResultOptionLabel } from "@/domain/sport-result-option";

export default async function ResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { eventId } = await params;
  const { error } = await searchParams;
  const access = await requireEventStaffAccess(eventId);
  if (access.role === "representative")
    return (
      <section className="empty-state">
        <h1>Tulemuste sisestamine ei ole esindajale kättesaadav</h1>
      </section>
    );
  const db = getDatabase();
  const [sportRows, publicationRows, locks] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder)),
    db
      .select()
      .from(publications)
      .where(
        and(eq(publications.eventId, eventId), eq(publications.kind, "sport")),
      ),
    db
      .select({
        sportId: sportLocks.sportId,
        username: users.username,
      })
      .from(sportLocks)
      .innerJoin(users, eq(users.id, sportLocks.ownerUserId))
      .where(gt(sportLocks.expiresAt, new Date())),
  ]);
  return (
    <div className="staff-workflow-page staff-results-page">
      <header className="page-header">
        <div>
          <EventPageEyebrow current="Tulemused">ÜRITUS</EventPageEyebrow>
          <h1>Tulemused</h1>
          <p>Ühel spordialal saab tulemusi korraga sisestada üks kasutaja.</p>
        </div>
      </header>
      {error ? <p className="form-error">{error}</p> : null}
      <section className="data-panel">
        <div className="sport-list">
          {sportRows.length === 0 ? (
            <p className="empty-state">Spordialasid ei ole.</p>
          ) : (
            sportRows.map((sport) => {
              const publication = publicationRows.find(
                (item) => item.sportId === sport.id,
              );
              const lock = locks.find((item) => item.sportId === sport.id);
              const publicState = publicSportState(
                sport.showLivePreliminary,
                publication?.state,
                sport.resultLifecycle,
              );
              const publicLabel = {
                final: "Avaldatud lõplikud tulemused",
                preliminary: "Avaldatud esialgsed tulemused",
                editing: "Avaldamata",
                hidden: "Avaldamata",
              }[publicState];
              const entryOpen =
                sport.resultLifecycle === "editing" && Boolean(lock);
              return (
                <article
                  className="sport-list-row result-sport-row"
                  key={sport.id}
                >
                  <span className="sport-order">{sport.displayOrder}.</span>
                  <div>
                    <Link
                      href={`/haldus/uritused/${eventId}/tulemused/${sport.id}`}
                    >
                      <strong>{sport.name}</strong>
                    </Link>
                    {lock || publicState === "editing" ? (
                      <small>
                        {publicState === "editing"
                          ? "Avalik vaade: sisestamisel"
                          : null}
                        {lock
                          ? `${publicState === "editing" ? " · " : ""}Muudab ${lock.username}`
                          : null}
                      </small>
                    ) : null}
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
                  <div
                    className="result-sport-statuses"
                    role="group"
                    aria-label="Sisestamise ja avaldamise olek"
                  >
                    <span
                      className={`state result-sport-status result-sport-status-${entryOpen ? "in-progress" : "empty"}`}
                    >
                      {entryOpen ? "Sisestamine avatud" : "Sisestamine suletud"}
                    </span>
                    <span
                      className={`state result-sport-status result-sport-status-${publicState === "final" || publicState === "preliminary" ? publicState : "empty"}`}
                    >
                      {publicLabel}
                    </span>
                  </div>
                  <div>
                    <Link
                      className="secondary-button"
                      href={`/haldus/uritused/${eventId}/tulemused/${sport.id}`}
                    >
                      Ava
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
