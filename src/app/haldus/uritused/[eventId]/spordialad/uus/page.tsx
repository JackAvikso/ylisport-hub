import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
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
          <EventPageEyebrow
            current="Lisa spordiala"
            parent={{ path: "spordialad", label: "Spordialad" }}
          >
            SPORDIALAD
          </EventPageEyebrow>
          <h1>Lisa spordiala</h1>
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
