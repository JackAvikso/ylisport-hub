import { and, asc, eq, ilike, inArray, ne, or } from "drizzle-orm";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  events,
  institutionMvpSelections,
  institutions,
  participants,
  publications,
  results,
  sports,
} from "@/db/schema";
import { formatCentiseconds } from "@/domain/results-ranking";
import { formatPlace } from "@/domain/scoring";

export default async function PublicEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug } = await params;
  const query = (await searchParams).q?.trim() ?? "";
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) notFound();
  const [sportRows, publicationRows] = await Promise.all([
    db
      .select()
      .from(sports)
      .where(eq(sports.eventId, event.id))
      .orderBy(asc(sports.displayOrder)),
    db.select().from(publications).where(eq(publications.eventId, event.id)),
  ]);
  const publishedSportIds = publicationRows
    .filter(
      (publication) =>
        publication.kind === "sport" &&
        publication.state !== "hidden" &&
        publication.sportId,
    )
    .map((publication) => publication.sportId!);
  const performancePublication = publicationRows.find(
    (publication) =>
      publication.kind === "performance" && publication.state !== "hidden",
  );
  const activityPublication = publicationRows.find(
    (publication) =>
      publication.kind === "activity" && publication.state !== "hidden",
  );
  const valuableParticipants = event.representativeAwardsLockedAt
    ? await db
        .select({
          institutionId: institutions.id,
          institutionName: institutions.name,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
        })
        .from(institutionMvpSelections)
        .innerJoin(
          institutions,
          eq(institutionMvpSelections.institutionId, institutions.id),
        )
        .innerJoin(
          participants,
          eq(institutionMvpSelections.participantId, participants.id),
        )
        .where(eq(institutionMvpSelections.eventId, event.id))
        .orderBy(asc(institutions.name))
    : [];
  let matches: Array<{
    sportId: string;
    entryId: string;
    participantId: string;
    sportName: string;
    resultType: "points" | "manual_place" | "time" | "points_and_time";
    participantName: string | null;
    externalId: string | null;
    resultStatus: "missing" | "valid" | "dsq" | "dns";
    points: string | null;
    elapsedCentiseconds: number | null;
    rankFrom: number | null;
    rankTo: number | null;
    publicationState: "hidden" | "preliminary" | "final";
  }> = [];
  if (query.length >= 2 && publishedSportIds.length > 0) {
    const pattern = `%${query.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
    matches = await db
      .select({
        sportId: sports.id,
        entryId: entries.id,
        participantId: participants.id,
        sportName: sports.name,
        resultType: sports.resultType,
        participantName: participants.fullName,
        externalId: participants.externalId,
        resultStatus: results.status,
        points: results.points,
        elapsedCentiseconds: results.elapsedCentiseconds,
        rankFrom: results.rankFrom,
        rankTo: results.rankTo,
        publicationState: publications.state,
      })
      .from(participants)
      .innerJoin(entryMembers, eq(entryMembers.participantId, participants.id))
      .innerJoin(entries, eq(entries.id, entryMembers.entryId))
      .innerJoin(results, eq(results.entryId, entries.id))
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .innerJoin(
        publications,
        and(
          eq(publications.sportId, sports.id),
          eq(publications.kind, "sport"),
          ne(publications.state, "hidden"),
        ),
      )
      .where(
        and(
          eq(participants.eventId, event.id),
          inArray(sports.id, publishedSportIds),
          or(
            ilike(participants.fullName, pattern),
            ilike(participants.externalId, pattern),
          ),
        ),
      )
      .limit(50);
  }
  return (
    <main className="public-shell">
      <header className="public-event-header">
        <Link className="public-brand" href="/">
          Spordiarvestus
        </Link>
        <div className="public-event-title">
          {event.logoPath ? (
            <Image
              alt={`${event.name} logo`}
              src={event.logoPath}
              width={88}
              height={88}
              unoptimized
            />
          ) : null}
          <div>
            <span className="eyebrow">TULEMUSED</span>
            <h1>{event.name}</h1>
            <p>
              {event.location}
              {event.startsAt
                ? ` · ${new Intl.DateTimeFormat("et-EE", { dateStyle: "long", timeZone: "Europe/Tallinn" }).format(event.startsAt)}`
                : ""}
            </p>
          </div>
        </div>
      </header>
      {performancePublication || activityPublication ? (
        <nav className="public-report-links">
          {performancePublication ? (
            <Link href={`/v/${slug}/paremus`}>Paremusarvestus</Link>
          ) : null}
          {activityPublication ? (
            <Link href={`/v/${slug}/aktiivsus`}>Aktiivsusarvestus</Link>
          ) : null}
        </nav>
      ) : null}
      <section className="personal-search">
        <div>
          <h2>Leia enda tulemused</h2>
          <p>Kirjuta osaleja ID või nimi.</p>
        </div>
        <form>
          <input
            name="q"
            defaultValue={query}
            placeholder="Näiteks 1042 või Mari Maasik"
          />
          <button className="primary-button" type="submit">
            Otsi
          </button>
        </form>
        {query.length >= 2 ? (
          <div className="search-matches">
            {matches.length === 0 ? (
              <p>Tulemusi ei leitud.</p>
            ) : (
              matches.map((match, index) => {
                const place =
                  match.rankFrom == null
                    ? ""
                    : formatPlace({
                        from: match.rankFrom,
                        to: match.rankTo ?? match.rankFrom,
                      });
                const result =
                  match.resultStatus === "dsq"
                    ? "DSQ"
                    : match.resultStatus === "dns"
                      ? "DNS"
                      : match.resultStatus === "missing"
                        ? "Tulemus puudub"
                        : match.resultType === "time"
                          ? formatCentiseconds(match.elapsedCentiseconds)
                          : match.resultType === "manual_place"
                            ? "—"
                            : match.resultType === "points_and_time"
                              ? `${match.points ?? ""} · ${formatCentiseconds(match.elapsedCentiseconds)}`
                              : (match.points ?? "");
                return (
                  <Link
                    href={`/v/${slug}/${match.sportId}#participant-${match.participantId}-${match.entryId}`}
                    key={`${match.sportId}_${match.externalId}_${index}`}
                  >
                    <strong>{match.participantName}</strong>
                    <span>
                      {match.externalId} · {match.sportName} ·{" "}
                      {place || "koht puudub"} · {result} ·{" "}
                      {match.publicationState === "final"
                        ? "lõplik"
                        : "esialgne"}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        ) : null}
      </section>
      {event.representativeAwardsLockedAt && valuableParticipants.length ? (
        <section className="public-mvp-section">
          <div className="public-section-heading">
            <div>
              <h2>Kõrgkoolide väärtuslikemad osalejad</h2>
              <p>Kõrgkoolide esindajate valikud</p>
            </div>
          </div>
          <div className="public-mvp-grid">
            {valuableParticipants.map((participant) => (
              <article key={participant.institutionId}>
                <small>{participant.institutionName}</small>
                <strong>{participant.fullName}</strong>
                <span>
                  {participant.externalId} · {participant.sex}
                </span>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section>
        <div className="public-section-heading">
          <div>
            <h2>Spordialad</h2>
            <p>{sportRows.length} ala</p>
          </div>
        </div>
        <div className="public-sport-list">
          {sportRows.map((sport) => {
            const publication = publicationRows.find(
              (item) => item.sportId === sport.id,
            );
            const available = publication && publication.state !== "hidden";
            return (
              <article key={sport.id}>
                <span className="public-sport-number">
                  {String(sport.displayOrder).padStart(2, "0")}
                </span>
                <div>
                  <strong>{sport.name}</strong>
                  <small>
                    {new Intl.DateTimeFormat("et-EE", {
                      dateStyle: "short",
                      timeStyle: "short",
                      timeZone: "Europe/Tallinn",
                    }).format(sport.startsAt)}
                  </small>
                </div>
                <span
                  className={`public-status ${publication?.state ?? "hidden"}`}
                >
                  {publication?.state === "final"
                    ? "Lõplikud tulemused"
                    : publication?.state === "preliminary"
                      ? "Esialgsed tulemused"
                      : "Tulemusi pole"}
                </span>
                {available ? (
                  <Link className="public-open" href={`/v/${slug}/${sport.id}`}>
                    Vaata →
                  </Link>
                ) : (
                  <span className="public-disabled">Pole avatud</span>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
