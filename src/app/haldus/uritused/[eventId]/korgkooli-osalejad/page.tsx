import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { ParticipantSearchList } from "./participant-search-list";
import { getRepresentativeParticipants } from "@/representatives/participants";

export default async function SchoolParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role !== "representative") notFound();
  const data = await getRepresentativeParticipants(eventId, access.user.id);
  if (!data) notFound();
  const { q = "" } = await searchParams;
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">MINU KÕRGKOOL</span>
          <h1>Kõrgkooli osalejad</h1>
          <p>
            {data.institutionShortName} · {data.rows.length} osalejat
          </p>
        </div>
        <Link
          className="secondary-button"
          href={`/api/events/${eventId}/representative-participants/xlsx`}
        >
          Laadi alla Excel
        </Link>
      </header>
      <ParticipantSearchList key={eventId} rows={data.rows} initialQuery={q} />
    </>
  );
}
