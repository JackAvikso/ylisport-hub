import { requireEventEditor } from "@/auth/session";
import { SportForm } from "../sport-form";

export default async function NewSportPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventEditor(eventId);
  return (
    <div className="staff-workflow-page staff-sports-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">SPORDIALAD</span>
          <h1>Lisa spordiala</h1>
          <p>Määra ala püsivad põhiseaded, algusaeg ja arvestusviis.</p>
        </div>
      </header>
      <SportForm eventId={eventId} />
    </div>
  );
}
