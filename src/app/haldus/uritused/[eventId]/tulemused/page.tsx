import { and, asc, eq, gt } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { publicSportState } from "@/results/public-sport-state";
import { publications, sportLocks, sports, users } from "@/db/schema";
import { sportResultOptionLabel } from "@/domain/sport-result-option";
import {
  resultStatusLabels,
  visibleResultStatus,
} from "@/domain/result-workflow-status";
import { openResultEditorAction } from "./actions";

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
        ownerUserId: sportLocks.ownerUserId,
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
          <span className="eyebrow">ÜRITUS</span>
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
                final: "Avaldatud lõplikud",
                preliminary: "Avaldatud esialgsed",
                editing: "Avalik vaade: sisestamisel",
                hidden: "Avaldamata",
              }[publicState];
              const status = visibleResultStatus(
                sport.resultLifecycle,
                publication?.state ?? null,
              );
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
                    <small>
                      {publicLabel}
                      {lock ? ` · muudab ${lock.username}` : ""}
                    </small>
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
                  <span
                    className={`state result-sport-status result-sport-status-${status}`}
                  >
                    {resultStatusLabels[status]}
                  </span>
                  <div>
                    {access.role !== "director" &&
                    lock &&
                    lock.ownerUserId !== access.user.id ? (
                      <span className="lock-owner">Kasutusel</span>
                    ) : access.role === "director" ||
                      sport.resultLifecycle === "final" ||
                      publication?.state === "preliminary" ||
                      publication?.state === "final" ? (
                      <Link
                        className="secondary-button"
                        href={`/haldus/uritused/${eventId}/tulemused/${sport.id}`}
                      >
                        Vaata
                      </Link>
                    ) : (
                      <form action={openResultEditorAction}>
                        <input name="eventId" type="hidden" value={eventId} />
                        <input name="sportId" type="hidden" value={sport.id} />
                        <button className="primary-button" type="submit">
                          {sport.resultLifecycle === "empty"
                            ? "Alusta sisestamist"
                            : "Ava"}
                        </button>
                      </form>
                    )}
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
