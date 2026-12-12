import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireEventAdmin } from "@/auth/session";
import { getParticipantImpact } from "@/participants/impact-service";
import { DeleteParticipantForm } from "./delete-form";

export default async function DeleteParticipantPage({
  params,
}: {
  params: Promise<{ eventId: string; participantId: string }>;
}) {
  const { eventId, participantId } = await params;
  await requireEventAdmin(eventId);
  const impact = await getParticipantImpact(eventId, participantId);
  if (!impact) notFound();
  const confirmationText =
    impact.participant.externalId ||
    impact.participant.fullName ||
    participantId;

  return (
    <>
      <header className="page-header">
        <div>
          <EventPageEyebrow
            current="Kustuta osaleja"
            parent={{ path: "osalejad", label: "Osalejad" }}
          >
            OSALEJAD
          </EventPageEyebrow>
          <h1>Kustuta {impact.participant.fullName || "nimeta osaleja"}</h1>
          <p>ID {impact.participant.externalId || "puudub"}</p>
        </div>
        <Link
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/osalejad`}
        >
          Tagasi
        </Link>
      </header>
      <section className="danger-zone participant-impact">
        <h2>See toiming on lõplik</h2>
        <p>
          Osaleja eemaldatakse kõigist registreeringutest ja tulemustest.
          Mõjutatud lõplikud alad avatakse uuesti ning võetakse avalikust maha.
        </p>
        <div className="impact-summary">
          <strong>{impact.sports.length} mõjutatud spordiala</strong>
          <strong>
            {impact.sports.reduce((sum, sport) => sum + sport.entries, 0)}{" "}
            registreeringut
          </strong>
          <strong>
            {impact.sports.reduce((sum, sport) => sum + sport.results, 0)}{" "}
            tulemust
          </strong>
        </div>
        {impact.sports.length ? (
          <ul>
            {impact.sports.map((sport) => (
              <li key={sport.sportId}>
                {sport.sportName}: {sport.entries} registreeringut,{" "}
                {sport.results} tulemust
                {sport.lifecycle === "final"
                  ? " · lõplik tulemus avatakse uuesti"
                  : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p>Seotud spordialasid ei ole.</p>
        )}
        {impact.activeLocks.length ? (
          <div className="blocking-message" role="alert">
            <strong>Kustutamine on praegu blokeeritud.</strong>
            {impact.activeLocks.map((lock) => (
              <span key={lock.sportId}>
                {lock.sportName} – sisestab {lock.username}
              </span>
            ))}
          </div>
        ) : null}
        <DeleteParticipantForm
          eventId={eventId}
          participantId={participantId}
          confirmationText={confirmationText}
          disabled={impact.activeLocks.length > 0}
        />
      </section>
    </>
  );
}
