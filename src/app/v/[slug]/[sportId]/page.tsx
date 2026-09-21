import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicResultTable } from "@/components/public-result-table";
import { PublicResultSearch } from "@/components/public-result-search";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getSportResultData } from "@/results/service";

export default async function PublicSportPage({
  params,
}: {
  params: Promise<{ slug: string; sportId: string }>;
}) {
  const { slug, sportId } = await params;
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
        eq(publications.sportId, sportId),
        eq(publications.kind, "sport"),
      ),
    )
    .limit(1);
  if (!publication || publication.state === "hidden") notFound();
  const data = await getSportResultData(event.id, sportId);
  if (!data) notFound();
  const searchTargets = data.rows.flatMap((row) =>
    data.members
      .filter((member) => member.entryId === row.entry.id)
      .map((member) => ({
        rowId: `participant-${member.participantId}-${row.entry.id}`,
        label: `${member.fullName}, ${member.externalId}`,
        search: `${member.externalId} ${member.fullName}`,
      })),
  );
  return (
    <main className="public-shell">
      <header className="public-result-header">
        <div>
          <Link href={`/v/${slug}`}>← Kõik spordialad</Link>
          <span className={`public-status ${publication.state}`}>
            {publication.state === "final"
              ? "Lõplikud tulemused"
              : "Esialgsed tulemused"}
          </span>
          <h1>{data.sport.name}</h1>
          <p>
            {event.name} · {event.location}
          </p>
          {publication.state === "preliminary" ? (
            <p className="preliminary-note">
              Esialgsed tulemused võivad veel muutuda.
            </p>
          ) : null}
        </div>
        <div className="public-export-actions">
          <Link
            className="secondary-button"
            href={`/api/public/${slug}/sports/${sportId}/xlsx`}
          >
            Excel
          </Link>
          {publication.state === "final" ? (
            <Link
              className="primary-button"
              href={`/api/public/${slug}/sports/${sportId}/pdf`}
            >
              PDF
            </Link>
          ) : null}
        </div>
      </header>
      <PublicResultSearch targets={searchTargets} />
      <PublicResultTable data={data} />
    </main>
  );
}
