import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { and, asc, count, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { requireEventAdminView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { entries, institutions, registrationLimits, sports } from "@/db/schema";
import { LimitsForm } from "./limits-form";

export default async function RegistrationLimitsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ sportId?: string }>;
}) {
  const { eventId } = await params;
  const { sportId } = await searchParams;
  const access = await requireEventAdminView(eventId);
  const db = getDatabase();
  const [sportRows, institutionRows] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(sports.openToRepresentatives, true),
        ),
      )
      .orderBy(asc(sports.displayOrder)),
    db
      .select({ id: institutions.id, name: institutions.shortName })
      .from(institutions)
      .where(eq(institutions.eventId, eventId))
      .orderBy(asc(institutions.shortName)),
  ]);
  const selected =
    sportRows.find((sport) => sport.id === sportId) ?? sportRows[0];
  const [limitRows, usageRows] = selected
    ? await Promise.all([
        db
          .select()
          .from(registrationLimits)
          .where(eq(registrationLimits.sportId, selected.id)),
        db
          .select({
            institutionId: entries.representedInstitutionId,
            category: entries.category,
            used: count(),
          })
          .from(entries)
          .where(
            and(
              eq(entries.sportId, selected.id),
              ne(entries.status, "withdrawn"),
            ),
          )
          .groupBy(entries.representedInstitutionId, entries.category),
      ])
    : [[], []];
  const values = Object.fromEntries(
    limitRows.map((row) => [
      `${row.institutionId}_${row.category}`,
      row.maximumEntries,
    ]),
  );
  const usage = Object.fromEntries(
    usageRows.map((row) => [`${row.institutionId}_${row.category}`, row.used]),
  );
  return (
    <div className="staff-workflow-page staff-registration-page">
      <header className="page-header">
        <div>
          <EventPageEyebrow
            current="Registreerimislimiidid"
            parent={{ path: "registreerimine", label: "Eelregistreerimine" }}
          >
            REGISTREERIMINE
          </EventPageEyebrow>
          <h1>Registreerimislimiidid</h1>
          <p>
            Tühi lahter tähendab 0. Muudatus rakendub kohe ega kustuta
            olemasolevaid registreeringuid.
          </p>
        </div>
        <Link
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/registreerimine`}
        >
          Tagasi ülevaatesse
        </Link>
      </header>
      {sportRows.length === 0 ? (
        <section className="empty-state">
          <h2>Esindajatele avatud alasid ei ole</h2>
          <p>
            Lülita spordiala põhiseadetes sisse „Ava kõrgkooli esindajatele
            registreerimiseks“.
          </p>
        </section>
      ) : (
        <>
          <nav className="sport-tabs">
            {sportRows.map((sport) => (
              <Link
                className={sport.id === selected?.id ? "active" : ""}
                href={`?sportId=${sport.id}`}
                key={sport.id}
              >
                {sport.displayOrder}. {sport.name}
              </Link>
            ))}
          </nav>
          {selected ? (
            <>
              <div className="section-heading">
                <div>
                  <h2>{selected.name}</h2>
                </div>
              </div>
              {access.role === "director" ? (
                <section className="data-panel">
                  <p>
                    Registreerimine suletakse{" "}
                    {selected.registrationDeadlineMinutes} minutit enne algust.
                  </p>
                  <table>
                    <thead>
                      <tr>
                        <th>Kõrgkool</th>
                        <th>Arvestus</th>
                        <th>Kasutuses / limiit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {institutionRows.flatMap((institution) =>
                        (selected.sexMode === "mixed"
                          ? ["mixed"]
                          : ["M", "N"]
                        ).map((category) => (
                          <tr key={`${institution.id}_${category}`}>
                            <td>{institution.name}</td>
                            <td>{category === "mixed" ? "Sega" : category}</td>
                            <td>
                              {usage[`${institution.id}_${category}`] ?? 0} /{" "}
                              {values[`${institution.id}_${category}`] ?? 0}
                            </td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </section>
              ) : (
                <LimitsForm
                  key={selected.id}
                  eventId={eventId}
                  sportId={selected.id}
                  sexMode={selected.sexMode}
                  institutions={institutionRows}
                  values={values}
                  usage={usage}
                  deadlineMinutes={selected.registrationDeadlineMinutes}
                />
              )}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
