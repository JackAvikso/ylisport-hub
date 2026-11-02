import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { formatEstonianDateTimeLocal } from "@/domain/datetime";
import { requireEventEditor } from "@/auth/session";
import { SportForm } from "../sport-form";

export default async function NewSportPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventEditor(eventId);
  const [event] = await getDatabase()
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  return (
    <div className="staff-workflow-page staff-sports-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">SPORDIALAD</span>
          <h1>Lisa spordiala</h1>
          <p>Määra ala põhiseaded, algusaeg ja arvestusviis.</p>
        </div>
      </header>
      <SportForm
        eventId={eventId}
        min={
          event?.startsAt
            ? formatEstonianDateTimeLocal(event.startsAt)
            : undefined
        }
        max={
          event?.endsAt ? formatEstonianDateTimeLocal(event.endsAt) : undefined
        }
      />
    </div>
  );
}
