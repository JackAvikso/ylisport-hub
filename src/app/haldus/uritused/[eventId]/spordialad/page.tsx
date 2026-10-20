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
import { moveSportAction } from "./actions";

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
  const canEdit = access.role !== "representative";
  return (
    <div className="staff-workflow-page staff-sports-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>Spordialad</h1>
          <p>Alade avalik järjekord, ajakava ja põhiseaded.</p>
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
            rows.map((sport, index) => {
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
                      )}
                    </small>
                  </div>
                  <time>
                    {new Intl.DateTimeFormat("et-EE", {
                      dateStyle: "short",
                      timeStyle: "short",
                      timeZone: "Europe/Tallinn",
                    }).format(sport.startsAt)}
                  </time>
                  <span className={`state state-${status}`}>
                    {resultStatusLabels[status]}
                  </span>
                  {access.role === "admin" ? (
                    <div className="order-actions">
                      <form action={moveSportAction}>
                        <input name="eventId" type="hidden" value={eventId} />
                        <input name="sportId" type="hidden" value={sport.id} />
                        <input name="direction" type="hidden" value="up" />
                        <button
                          className="link-button"
                          disabled={index === 0}
                          type="submit"
                          aria-label="Liiguta üles"
                        >
                          ↑
                        </button>
                      </form>
                      <form action={moveSportAction}>
                        <input name="eventId" type="hidden" value={eventId} />
                        <input name="sportId" type="hidden" value={sport.id} />
                        <input name="direction" type="hidden" value="down" />
                        <button
                          className="link-button"
                          disabled={index === rows.length - 1}
                          type="submit"
                          aria-label="Liiguta alla"
                        >
                          ↓
                        </button>
                      </form>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
