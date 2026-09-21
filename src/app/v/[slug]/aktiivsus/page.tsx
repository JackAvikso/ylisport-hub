import { and, eq, isNull, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ParticipantActivityTable,
  SchoolReportTable,
} from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getActivityReport } from "@/reports/service";

export default async function PublicActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; view?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) notFound();
  const [publication] = await db
    .select()
    .from(publications)
    .where(
      and(
        eq(publications.eventId, event.id),
        eq(publications.kind, "activity"),
        isNull(publications.sportId),
        ne(publications.state, "hidden"),
      ),
    )
    .limit(1);
  if (!publication) notFound();
  const sportPubs = await db
    .select({ sportId: publications.sportId })
    .from(publications)
    .where(
      and(
        eq(publications.eventId, event.id),
        eq(publications.kind, "sport"),
        ne(publications.state, "hidden"),
      ),
    );
  const report = await getActivityReport(
    event.id,
    new Set(sportPubs.flatMap((row) => (row.sportId ? [row.sportId] : []))),
  );
  const search = query.q?.trim().toLocaleLowerCase("et-EE") ?? "";
  const participantRows = search
    ? report.participantRows.filter(
        (row) =>
          row.externalId.toLocaleLowerCase("et-EE").includes(search) ||
          row.fullName.toLocaleLowerCase("et-EE").includes(search),
      )
    : report.participantRows.slice(0, 100);
  return (
    <main className="public-shell">
      <header className="public-result-header">
        <div>
          <Link href={`/v/${slug}`}>← Ürituse avaleht</Link>
          <span className={`public-status ${publication.state}`}>
            {publication.state === "final"
              ? "Lõplikud tulemused"
              : "Esialgsed tulemused"}
          </span>
          <h1>Aktiivsusarvestus</h1>
          <p>{event.name}</p>
        </div>
      </header>
      <nav className="report-tabs">
        <Link className={query.view !== "schools" ? "active" : ""} href="?">
          Osalejad
        </Link>
        <Link
          className={query.view === "schools" ? "active" : ""}
          href="?view=schools"
        >
          Kõrgkoolid
        </Link>
      </nav>
      {query.view === "schools" ? (
        <SchoolReportTable columns={report.columns} rows={report.schoolRows} />
      ) : (
        <>
          <form className="report-search">
            <input
              name="q"
              defaultValue={query.q}
              placeholder="Otsi enda ID või nime järgi"
            />
            <button className="primary-button" type="submit">
              Otsi
            </button>
          </form>
          {!search ? (
            <p className="form-note">
              Kuvatakse esimesed 100 osalejat. Enda rea leidmiseks kasuta
              otsingut.
            </p>
          ) : null}
          <ParticipantActivityTable
            columns={report.columns}
            rows={participantRows}
            highlight={search}
          />
        </>
      )}
    </main>
  );
}
