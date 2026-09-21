import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { sports } from "@/db/schema";
import { moveSportAction } from "./actions";

const resultLabels = {
  points: "Punktid",
  manual_place: "Koht käsitsi",
  time: "Aeg",
  points_and_time: "Tulemus + aeg",
} as const;

export default async function SportsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventStaffAccess(eventId);
  const rows = await getDatabase()
    .select()
    .from(sports)
    .where(eq(sports.eventId, eventId))
    .orderBy(asc(sports.displayOrder));
  const canEdit = access.role !== "representative";
  return (
    <>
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
            rows.map((sport, index) => (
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
                      : `Võistkond · max ${sport.teamMaxSize}`}{" "}
                    ·{" "}
                    {sport.sexMode === "mixed" ? "Ühisarvestus" : "M/N eraldi"}{" "}
                    · {resultLabels[sport.resultType]}
                  </small>
                </div>
                <time>
                  {new Intl.DateTimeFormat("et-EE", {
                    dateStyle: "short",
                    timeStyle: "short",
                    timeZone: "Europe/Tallinn",
                  }).format(sport.startsAt)}
                </time>
                <span
                  className={`state state-${sport.resultLifecycle === "final" ? "finished" : sport.resultLifecycle === "empty" ? "draft" : "active"}`}
                >
                  {sport.resultLifecycle === "empty"
                    ? "Tulemusi pole"
                    : sport.resultLifecycle === "final"
                      ? "Lõplik"
                      : "Sisestamisel"}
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
            ))
          )}
        </div>
      </section>
    </>
  );
}
