import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";

export default async function ManagedPublicResultsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventAccess(eventId);
  const [event] = await getDatabase()
    .select({
      publicSlug: events.publicSlug,
      name: events.name,
      status: events.status,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();

  if (event.status === "draft") {
    return (
      <section className="data-panel">
        <h1>Avalikud tulemused pole veel avatud</h1>
        <p>
          Üritus on ettevalmistamisel. Avalik tulemuste leht muutub nähtavaks
          pärast ürituse avamist.
        </p>
        <Link
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/seaded`}
        >
          Ürituse seaded
        </Link>
      </section>
    );
  }

  return (
    <div className="management-public-results">
      <iframe
        title={`${event.name} avalikud tulemused`}
        src={`/v/${encodeURIComponent(event.publicSlug)}`}
      />
    </div>
  );
}
