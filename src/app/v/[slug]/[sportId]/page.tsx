import { publicSportState } from "@/results/public-sport-state";
import { DashboardAutoRefresh } from "@/app/dashboard/[slug]/dashboard-auto-refresh";
import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicResultTable } from "@/components/public-result-table";
import { PublicResultSearch } from "@/components/public-result-search";
import { PublicResultHeader } from "@/components/public-result-header";
import { FestivalPublicLayout } from "@/components/festival-public-layout";
import { getDatabase } from "@/db/client";
import { events, publications } from "@/db/schema";
import { getSportResultData } from "@/results/service";
import { matchesParticipantSearch } from "@/participants/search";
import { ReportErrorForm } from "../report-error-form";

export default async function PublicSportPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; sportId: string }>;
  searchParams: Promise<{ q?: string; person?: string; sugu?: string }>;
}) {
  const { slug, sportId } = await params;
  const search = await searchParams;
  const query = (search.q ?? "").trim().slice(0, 100);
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
  const data = await getSportResultData(event.id, sportId);
  if (!data) notFound();
  const state = publicSportState(
    data.sport.showLivePreliminary,
    publication?.state,
    data.sport.resultLifecycle,
  );
  if (state === "hidden") notFound();
  const live = state !== "final" && data.sport.showLivePreliminary === true;
  const selectedCategory =
    data.sport.sexMode === "mixed"
      ? undefined
      : search.sugu === "N"
        ? "N"
        : search.sugu === "M" || data.rankedByCategory.M.length > 0
          ? "M"
          : "N";
  const categoryHref = (category: "M" | "N") => {
    const params = new URLSearchParams({ sugu: category });
    if (query) params.set("q", query);
    if (query && search.person) params.set("person", search.person);
    return `?${params.toString()}`;
  };
  const searchTargets = data.rows.flatMap((row) =>
    data.members
      .filter((member) => member.entryId === row.entry.id)
      .map((member) => ({
        rowId: `participant-${member.participantId}-${row.entry.id}`,
        participantId: member.participantId,
        externalId: member.externalId,
        fullName: member.fullName,
        institutionName: member.institutionName,
      })),
  );
  const matchedRowIds = query
    ? searchTargets
        .filter((target) =>
          search.person
            ? target.participantId === search.person
            : matchesParticipantSearch(
                query,
                target.externalId,
                target.fullName,
              ),
        )
        .map((target) => target.rowId)
    : [];
  return (
    <FestivalPublicLayout eventName={event.name} logoPath={event.logoPath}>
      {live ? <DashboardAutoRefresh /> : null}
      <PublicResultHeader
        actions={
          <div className="public-export-actions">
            {data.sport.tournamentUrl ? (
              <a
                className="secondary-button"
                href={data.sport.tournamentUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Turniiritabel
              </a>
            ) : null}
            {publication && publication.state !== "hidden" ? (
              <ReportErrorForm
                selectedSportId={sportId}
                slug={slug}
                sports={[{ id: sportId, name: data.sport.name }]}
              />
            ) : null}
            {state === "final" ? (
              <Link
                className="primary-button"
                href={`/api/public/${slug}/sports/${sportId}/pdf`}
              >
                PDF
              </Link>
            ) : null}
          </div>
        }
        backHref={`/v/${slug}`}
        backLabel="Kõik spordialad"
        note={
          state !== "final" ? (
            <p className="preliminary-note">
              {state === "editing"
                ? "Salvestatud tulemused uuenevad automaatselt."
                : "Esialgsed tulemused võivad veel muutuda."}
            </p>
          ) : null
        }
        title={data.sport.name}
      />
      <PublicResultSearch
        action={`/v/${encodeURIComponent(slug)}/${encodeURIComponent(sportId)}`}
        initialQuery={query}
        matchCount={matchedRowIds.length}
        targets={searchTargets}
        selectedCategory={selectedCategory}
      />
      {query ? (
        <section
          className="data-panel public-report-panel public-search-results"
          id="otsingu-tulemused"
        >
          <h2>Sinu tulemused</h2>
          {matchedRowIds.length ? (
            <PublicResultTable
              data={data}
              rowIdPrefix="search-result"
              rowIds={matchedRowIds}
            />
          ) : (
            <p>Tulemusi ei leitud.</p>
          )}
        </section>
      ) : null}
      <section className="data-panel public-report-panel">
        <div className="public-result-state-row">
          <span className={`public-status ${state}`}>
            {state === "final"
              ? "Lõplikud tulemused"
              : state === "editing"
                ? "Sisestamisel"
                : "Esialgsed tulemused"}
          </span>
        </div>
        {selectedCategory ? (
          <nav
            aria-label="Spordiala arvestus"
            className="report-tabs public-sport-sex-tabs"
          >
            <Link
              aria-current={selectedCategory === "M" ? "page" : undefined}
              className={selectedCategory === "M" ? "active" : ""}
              href={categoryHref("M")}
            >
              Mehed
            </Link>
            <Link
              aria-current={selectedCategory === "N" ? "page" : undefined}
              className={selectedCategory === "N" ? "active" : ""}
              href={categoryHref("N")}
            >
              Naised
            </Link>
          </nav>
        ) : null}
        <PublicResultTable data={data} selectedCategory={selectedCategory} />
      </section>
    </FestivalPublicLayout>
  );
}
