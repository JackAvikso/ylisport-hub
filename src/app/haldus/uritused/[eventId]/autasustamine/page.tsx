import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireEventAwardView } from "@/auth/session";
import {
  getAwardsData,
  sortAwardSports,
  type AwardPublicationState,
} from "@/awards/service";
import { getAwardSummaryData } from "@/awards/summary-service";
import { getDatabase } from "@/db/client";
import { awardReviewChecks } from "@/db/schema";
import { AutoSubmitSelect } from "./auto-submit-select";
import { AwardAccordion } from "./award-accordion";
import { AwardOverview } from "./award-overview";
import { AwardPrintDialog } from "./award-print-dialog";
import { AwardReviewBoard } from "./award-review-board";
import {
  AwardActivityRanking,
  AwardPerformanceTable,
} from "./award-summary-tables";
import type { AwardStatus } from "./award-status";

function categoryLabel(category: "M" | "N" | "mixed") {
  return category === "M"
    ? "Mehed"
    : category === "N"
      ? "Naised"
      : "Segaarvestus";
}

function publicationTime(value: Date | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("et-EE", {
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
    timeZone: "Europe/Tallinn",
  }).format(value);
}

export default async function AwardsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    view?: string;
    sport?: string;
    state?: string;
    sort?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventAwardView(eventId);
  const [data, reviewedRows, summaries] = await Promise.all([
    getAwardsData(eventId),
    getDatabase()
      .select({
        itemKey: awardReviewChecks.itemKey,
        awardedAt: awardReviewChecks.awardedAt,
      })
      .from(awardReviewChecks)
      .where(eq(awardReviewChecks.eventId, eventId)),
    getAwardSummaryData(eventId),
  ]);
  if (!data) notFound();
  const initialStatuses: Record<string, AwardStatus> = Object.fromEntries(
    reviewedRows.map((row) => [
      row.itemKey,
      row.awardedAt ? "awarded" : "ready",
    ]),
  );
  const selectedState: AwardPublicationState | undefined =
    query.state === "hidden" ||
    query.state === "preliminary" ||
    query.state === "final"
      ? query.state
      : undefined;
  const selectedSort = query.sort === "updated" ? "updated" : "order";
  const shownSports = sortAwardSports(
    data.sports.filter(
      (sport) =>
        (!query.sport || sport.id === query.sport) &&
        (!selectedState || sport.publicationState === selectedState),
    ),
    selectedSort,
  );
  const valuableState: AwardPublicationState = data.valuableParticipants.length
    ? data.event.representativeAwardsLockedAt
      ? "final"
      : "preliminary"
    : "hidden";
  const showActivity =
    data.event.individualActivityTopEnabled &&
    (!selectedState || data.activityPublicationState === selectedState);
  const showValuable = !selectedState || valuableState === selectedState;
  const canPrintValuable = data.event.allowValuableParticipant !== false;
  const showPerformance =
    !selectedState || summaries.performanceState === selectedState;
  const showActivityRanking =
    !selectedState || summaries.activityState === selectedState;
  const basePath = `/haldus/uritused/${eventId}/autasustamine`;
  const isOverview = query.view === "overview";
  const header = (
    <header className="page-header">
      <div>
        <EventPageEyebrow current="Autasustamine">
          AUTASUSTAMINE
        </EventPageEyebrow>
        <h1>Autasustamine</h1>
        <p>
          Tulemused on avaldatud {data.publishedSportCount} alal{" "}
          {data.sports.length}-st.
        </p>
      </div>
      <div className="report-actions">
        <AwardPrintDialog
          eventId={eventId}
          initialSort={selectedSort}
          initiallySelected={[
            ...shownSports.map((sport) => sport.id),
            ...(showActivity ? ["activity"] : []),
            ...(canPrintValuable && showValuable ? ["valuable"] : []),
            ...(showPerformance ? ["performance"] : []),
            ...(showActivityRanking ? ["activity-ranking"] : []),
          ]}
          items={[
            ...data.sports.map((sport) => ({
              id: sport.id,
              label: `${sport.displayOrder}. ${sport.name}`,
              state: sport.publicationState,
              awardStatus: initialStatuses[sport.id] ?? "working",
            })),
            ...(data.event.individualActivityTopEnabled
              ? [
                  {
                    id: "activity",
                    label: "Individuaalse aktiivsuse TOP",
                    state: data.activityPublicationState,
                    awardStatus: initialStatuses.activity ?? "working",
                  },
                ]
              : []),
            ...(canPrintValuable
              ? [
                  {
                    id: "valuable",
                    label: "Väärtuslikumad osalejad",
                    state: valuableState,
                    awardStatus: initialStatuses.valuable ?? "working",
                  },
                ]
              : []),
            {
              id: "performance",
              label: "Tulemusarvestus",
              state: summaries.performanceState,
              stateLabel:
                summaries.performanceState === "hidden"
                  ? "Avaldamata"
                  : undefined,
              awardStatus: initialStatuses.performance ?? "working",
            },
            {
              id: "activity-ranking",
              label: "Aktiivsusarvestus",
              state: summaries.activityState,
              stateLabel:
                summaries.activityState === "hidden" ? "Avaldamata" : undefined,
              awardStatus: initialStatuses["activity-ranking"] ?? "working",
            },
          ]}
        />
      </div>
    </header>
  );
  const viewTabs = (
    <nav
      aria-label="Autasustamise vaade"
      className="report-tabs awards-view-tabs"
    >
      <Link className={!isOverview ? "active" : ""} href={basePath}>
        Auhinnasaajad
      </Link>
      <Link
        className={isOverview ? "active" : ""}
        href={`${basePath}?view=overview`}
      >
        Ülevaade
      </Link>
    </nav>
  );

  if (isOverview)
    return (
      <>
        {header}
        {viewTabs}
        <AwardOverview
          data={data}
          summaries={summaries}
          statuses={initialStatuses}
          valuableState={valuableState}
        />
      </>
    );

  return (
    <>
      <AwardReviewBoard
        canManage={access.role === "admin" || access.role === "awarder"}
        initialStatuses={initialStatuses}
        before={
          <>
            {header}
            {viewTabs}
            <form className="data-panel awards-filter" data-no-unsaved-warning>
              <label>
                Spordiala
                <AutoSubmitSelect
                  defaultValue={query.sport ?? ""}
                  key={query.sport ?? ""}
                  name="sport"
                >
                  <option value="">Kõik spordialad</option>
                  {data.sports.map((sport) => (
                    <option key={sport.id} value={sport.id}>
                      {sport.displayOrder}. {sport.name}
                    </option>
                  ))}
                </AutoSubmitSelect>
              </label>
              <label>
                Järjestus
                <AutoSubmitSelect
                  defaultValue={selectedSort}
                  key={selectedSort}
                  name="sort"
                >
                  <option value="order">Spordialade järjekord</option>
                  <option value="updated">Viimati muudetud</option>
                </AutoSubmitSelect>
              </label>
              <label>
                Tulemuse olek
                <AutoSubmitSelect
                  defaultValue={selectedState ?? ""}
                  key={selectedState ?? ""}
                  name="state"
                >
                  <option value="">Kõik olekud</option>
                  <option value="preliminary">Esialgne tulemus</option>
                  <option value="final">Kinnitatud tulemus</option>
                  <option value="hidden">Tulemus puudub</option>
                </AutoSubmitSelect>
              </label>
              {query.sport || selectedState || selectedSort === "updated" ? (
                <Link
                  className="secondary-button"
                  href={`/haldus/uritused/${eventId}/autasustamine`}
                >
                  Tühjenda
                </Link>
              ) : null}
            </form>
          </>
        }
      >
        {shownSports.map((sport) => {
          const categories =
            sport.sexMode === "mixed"
              ? (["mixed"] as const)
              : (["M", "N"] as const);
          return (
            <AwardAccordion
              eventId={eventId}
              key={sport.id}
              note={
                sport.publicationState === "hidden"
                  ? undefined
                  : `Avaldatud ${publicationTime(sport.publishedAt) ?? "aeg puudub"}`
              }
              reviewKey={sport.id}
              state={sport.publicationState}
              title={sport.name}
            >
              {sport.publicationState === "hidden" ? (
                <p className="empty-state">Tulemus puudub</p>
              ) : (
                <div className="award-category-grid">
                  {categories.map((category) => {
                    const placements = sport.placements.filter(
                      (placement) => placement.category === category,
                    );
                    return (
                      <section key={category}>
                        <h3>{categoryLabel(category)}</h3>
                        {placements.length ? (
                          <div className="award-table-wrap">
                            <table className="award-table">
                              <thead>
                                <tr>
                                  <th>Koht</th>
                                  <th>ID</th>
                                  <th>Nimi</th>
                                  {sport.sexMode === "mixed" ? (
                                    <th>Sugu</th>
                                  ) : null}
                                  <th>Kõrgkool</th>
                                  {sport.form === "team" ? (
                                    <th>Võistkond</th>
                                  ) : null}
                                  <th>Tulemus</th>
                                </tr>
                              </thead>
                              <tbody>
                                {placements.flatMap((placement) =>
                                  placement.members.map((member, index) => (
                                    <tr
                                      key={`${placement.entryId}-${member.participantId}`}
                                    >
                                      {index === 0 ? (
                                        <td
                                          className="award-group-cell"
                                          rowSpan={placement.members.length}
                                        >
                                          {placement.place}
                                        </td>
                                      ) : null}
                                      <td>{member.externalId}</td>
                                      <td>
                                        <strong>{member.fullName}</strong>
                                      </td>
                                      {sport.sexMode === "mixed" ? (
                                        <td>{member.sex}</td>
                                      ) : null}
                                      <td>{member.institutionName}</td>
                                      {sport.form === "team" && index === 0 ? (
                                        <td
                                          className="award-group-cell"
                                          rowSpan={placement.members.length}
                                        >
                                          {placement.teamName}
                                        </td>
                                      ) : null}
                                      {index === 0 ? (
                                        <td
                                          className="award-group-cell"
                                          rowSpan={placement.members.length}
                                        >
                                          {placement.result}
                                        </td>
                                      ) : null}
                                    </tr>
                                  )),
                                )}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="empty-row">
                            Esikolmiku tulemused puuduvad.
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </AwardAccordion>
          );
        })}

        {showActivity ? (
          <AwardAccordion
            eventId={eventId}
            note={
              data.activityPublicationState === "hidden"
                ? undefined
                : "Avaldatud"
            }
            reviewKey="activity"
            state={data.activityPublicationState}
            title="Individuaalse aktiivsuse TOP"
          >
            {data.activityPublicationState === "hidden" ? (
              <p className="empty-state">Tulemus puudub</p>
            ) : (
              <div className="activity-winner-grid">
                {(["M", "N"] as const).map((sex) => (
                  <section key={sex}>
                    <h3>{sex === "M" ? "Mehed" : "Naised"}</h3>
                    {data.activityWinners[sex].length ? (
                      <div className="award-table-wrap">
                        <table className="award-table">
                          <thead>
                            <tr>
                              <th>Koht</th>
                              <th>ID</th>
                              <th>Nimi</th>
                              <th>Kõrgkool</th>
                              <th>Osalusi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.activityWinners[sex].map((winner) => (
                              <tr key={winner.participantId}>
                                <td>{winner.place}</td>
                                <td>{winner.externalId}</td>
                                <td>
                                  <strong>{winner.fullName}</strong>
                                </td>
                                <td>{winner.institutionName}</td>
                                <td>{winner.total}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="empty-row">Tulemus puudub</p>
                    )}
                  </section>
                ))}
              </div>
            )}
          </AwardAccordion>
        ) : null}

        {showValuable ? (
          <AwardAccordion
            eventId={eventId}
            note={`${data.valuableParticipants.length}/${data.valuableParticipantInstitutionCount} sisestatud`}
            reviewKey="valuable"
            state={valuableState}
            title="Väärtuslikumad osalejad"
          >
            <p className="awards-missing-institutions">
              <strong>Puudu:</strong>{" "}
              {data.valuableParticipantMissingInstitutions.length
                ? data.valuableParticipantMissingInstitutions.join(", ")
                : "ei ole"}
            </p>
            {data.event.allowValuableParticipant === false ? (
              <p>Üritusel ei ole lubatud väärtusliku valimine</p>
            ) : data.valuableParticipants.length ? (
              <div className="award-table-wrap">
                <table className="award-table">
                  <thead>
                    <tr>
                      <th>Kõrgkool</th>
                      <th>ID</th>
                      <th>Nimi</th>
                      <th>Sugu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.valuableParticipants.map((participant) => (
                      <tr key={participant.institutionId}>
                        <td>{participant.institutionName}</td>
                        <td>{participant.externalId}</td>
                        <td>
                          <strong>{participant.fullName}</strong>
                        </td>
                        <td>{participant.sex}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-state">
                Ükski kõrgkool ei ole valikut teinud.
              </p>
            )}
          </AwardAccordion>
        ) : null}

        {showPerformance ? (
          <AwardAccordion
            eventId={eventId}
            reviewKey="performance"
            state={summaries.performanceState}
            stateLabel={
              summaries.performanceState === "hidden" ? "Avaldamata" : undefined
            }
            title="Tulemusarvestus"
          >
            <AwardPerformanceTable rows={summaries.performanceRows} />
          </AwardAccordion>
        ) : null}

        {showActivityRanking ? (
          <AwardAccordion
            eventId={eventId}
            reviewKey="activity-ranking"
            state={summaries.activityState}
            stateLabel={
              summaries.activityState === "hidden" ? "Avaldamata" : undefined
            }
            title="Aktiivsusarvestus"
          >
            <AwardActivityRanking
              summary={summaries}
              showPoints={data.event.activityCoefficient !== 0}
            />
          </AwardAccordion>
        ) : null}
      </AwardReviewBoard>
      {!showActivity &&
      !showValuable &&
      !showPerformance &&
      !showActivityRanking &&
      shownSports.length === 0 ? (
        <p className="data-panel empty-state">
          Valitud olekuga autasustamise tulemusi ei ole.
        </p>
      ) : null}
    </>
  );
}
