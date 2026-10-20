import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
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
    .select({ publicSlug: events.publicSlug, name: events.name })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();

  return (
    <div className="management-public-results">
      <iframe
        title={`${event.name} avalikud tulemused`}
        src={`/v/${encodeURIComponent(event.publicSlug)}`}
      />
    </div>
  );
}
