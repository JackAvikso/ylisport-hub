import { publicSportState } from "@/results/public-sport-state";
import { DashboardAutoRefresh } from "@/app/dashboard/[slug]/dashboard-auto-refresh";
import { SchoolName } from "@/components/school-name";
import { and, asc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FestivalPublicLayout } from "@/components/festival-public-layout";
import { PublicResultsNavigation } from "@/components/public-results-navigation";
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
import { ReportErrorForm } from "./report-error-form";
import { PublicSportList } from "./public-sport-list";
import { PersonalResultSearch } from "./personal-result-search";
import { canSearchParticipant } from "@/participants/search";
import { participantSearchCondition } from "@/participants/search-sql";

export default async function PublicEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; person?: string }>;
}) {
  const { slug } = await params;
  const search = await searchParams;
  const query = search.q?.trim() ?? "";
  const selectedPersonId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      search.person ?? "",
    )
      ? search.person
      : undefined;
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
  const publicationsBySport = new Map(
    publicationRows
      .filter((item) => item.kind === "sport")
      .map((item) => [item.sportId, item.state]),
  );
  const publishedSportIds = sportRows
    .filter(
      (sport) =>
        publicSportState(
          sport.showLivePreliminary,
          publicationsBySport.get(sport.id),
        ) !== "hidden",
    )
    .map((sport) => sport.id);
  const reportableSports = sportRows
    .filter(
      (sport) =>
        publishedSportIds.includes(sport.id) &&
        publicationsBySport.has(sport.id) &&
        publicationsBySport.get(sport.id) !== "hidden",
    )
    .map((sport) => ({ id: sport.id, name: sport.name }));
  const valuableParticipants =
    event.allowValuableParticipant && event.representativeAwardsLockedAt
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
    sportName: string;
    category: string;
    entryId: string;
    participantId: string;
    resultType:
      | "points"
      | "manual_place"
      | "time"
      | "points_and_time"
      | "non_stop"
      | "combined_stages";
    participantName: string | null;
    institutionName: string | null;
    resultStatus: "missing" | "valid" | "dsq" | "dns";
    points: string | null;
    performancePoints: string | null;
    elapsedCentiseconds: number | null;
    rankFrom: number | null;
    rankTo: number | null;
  }> = [];
  if (
    (canSearchParticipant(query) || selectedPersonId) &&
    publishedSportIds.length > 0
  ) {
    matches = await db
      .select({
        sportId: sports.id,
        sportName: sports.name,
        category: entries.category,
        entryId: entries.id,
        participantId: participants.id,
        resultType: sports.resultType,
        participantName: participants.fullName,
        institutionName: institutions.name,
        resultStatus: results.status,
        points: results.points,
        performancePoints: results.performancePoints,
        elapsedCentiseconds: results.elapsedCentiseconds,
        rankFrom: results.rankFrom,
        rankTo: results.rankTo,
      })
      .from(participants)
      .leftJoin(institutions, eq(institutions.id, participants.institutionId))
      .innerJoin(entryMembers, eq(entryMembers.participantId, participants.id))
      .innerJoin(entries, eq(entries.id, entryMembers.entryId))
      .innerJoin(results, eq(results.entryId, entries.id))
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .where(
        and(
          eq(participants.eventId, event.id),
          eq(entries.status, "registered"),
          inArray(sports.id, publishedSportIds),
          selectedPersonId
            ? eq(participants.id, selectedPersonId)
            : participantSearchCondition(query),
        ),
      )
      .orderBy(asc(participants.fullName), asc(sports.displayOrder));
  }
  const participationSummaries = new Map<
    string,
    { name: string; participations: Set<string> }
  >();
  for (const match of matches) {
    const summary = participationSummaries.get(match.participantId) ?? {
      name: match.participantName ?? "—",
      participations: new Set<string>(),
    };
    if (match.resultStatus === "valid" || match.resultStatus === "dsq")
      summary.participations.add(match.sportId + ":" + match.category);
    participationSummaries.set(match.participantId, summary);
  }
  const showPerformancePoints = matches.some(
    (match) => match.performancePoints != null,
  );
  return (
    <FestivalPublicLayout eventName={event.name} logoPath={event.logoPath}>
      <DashboardAutoRefresh />
      <div className="festival-toolbar">
        <PublicResultsNavigation active="sports" slug={slug} />
        <div className="festival-report-action">
          <ReportErrorForm slug={slug} sports={reportableSports} />
        </div>
      </div>
      <section className="personal-search">
        <div>
          <h2>Otsi oma tulemust</h2>
        </div>
        <PersonalResultSearch initialQuery={query} slug={slug} />
        {canSearchParticipant(query) || selectedPersonId ? (
          <div
            className={`search-matches with-sport${showPerformancePoints ? " has-performance-points" : ""}`}
          >
            {[...participationSummaries].map(([id, summary]) => (
              <p key={id}>
                <strong>{summary.name}</strong> · Osalusi kokku:{" "}
                <strong>{summary.participations.size}</strong>
              </p>
            ))}
            {matches.length === 0 ? (
              <p>Tulemusi ei leitud.</p>
            ) : (
              <div className="search-match-heading" aria-hidden="true">
                <span>Koht</span>
                <span>Nimi</span>
                <span>Spordiala</span>
                <span>Kool</span>
                <span>Tulemus</span>
                {showPerformancePoints ? (
                  <span>Tulemusarvestuse punktid</span>
                ) : null}
              </div>
            )}
            {matches.map((match) => {
              const place =
                match.rankFrom == null
                  ? "—"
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
                  key={`${match.sportId}_${match.entryId}_${match.participantId}`}
                >
                  <span>{place}</span>
                  <strong>{match.participantName ?? "—"}</strong>
                  <span>{match.sportName}</span>
                  <SchoolName name={match.institutionName ?? "—"} />
                  <span>{result || "—"}</span>
                  {showPerformancePoints ? (
                    <span>
                      {match.performancePoints != null
                        ? `${Number(match.performancePoints)} p`
                        : "—"}
                    </span>
                  ) : null}
                </Link>
              );
            })}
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
                <small>
                  <SchoolName name={participant.institutionName} />
                </small>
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
        <PublicSportList
          slug={slug}
          sports={sportRows.map((sport) => ({
            id: sport.id,
            name: sport.name,
            tournamentUrl: sport.tournamentUrl,
            displayOrder: sport.displayOrder,
            state: publicSportState(
              sport.showLivePreliminary,
              publicationsBySport.get(sport.id),
              sport.resultLifecycle,
            ),
          }))}
        />
      </section>
    </FestivalPublicLayout>
  );
}
