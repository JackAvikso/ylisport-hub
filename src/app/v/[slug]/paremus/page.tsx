import { and, eq, isNull, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SchoolReportTable } from "@/components/report-tables";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getPerformanceReport } from "@/reports/service";

export default async function PublicPerformancePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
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
        eq(publications.kind, "performance"),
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
  const report = await getPerformanceReport(
    event.id,
    new Set(sportPubs.flatMap((row) => (row.sportId ? [row.sportId] : []))),
  );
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
          <h1>Kõrgkoolide paremusarvestus</h1>
          <p>{event.name}</p>
        </div>
      </header>
      <SchoolReportTable columns={report.columns} rows={report.rows} />
    </main>
  );
}
