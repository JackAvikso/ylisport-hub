import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireEventStaffAccess } from "@/auth/session";
import {
  getAwardsData,
  sortAwardSports,
  type AwardPublicationState,
} from "@/awards/service";
import { getDatabase } from "@/db/client";
import { awardReviewChecks } from "@/db/schema";
import { AutoSubmitSelect } from "./auto-submit-select";
import { AwardAccordion } from "./award-accordion";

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
    timeZone: "Europe/Tallinn",
  }).format(value);
}

export default async function AwardsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    sport?: string;
    state?: string;
    sort?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  await requireEventStaffAccess(eventId);
  const [data, reviewedRows] = await Promise.all([
    getAwardsData(eventId),
    getDatabase()
      .select({ itemKey: awardReviewChecks.itemKey })
      .from(awardReviewChecks)
      .where(eq(awardReviewChecks.eventId, eventId)),
  ]);
  if (!data) notFound();
  const reviewedKeys = new Set(reviewedRows.map((row) => row.itemKey));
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
    !selectedState || data.activityPublicationState === selectedState;
  const showValuable = !selectedState || valuableState === selectedState;

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">AUTASUSTAMINE</span>
          <h1>Auhinnasaajad</h1>
          <p>
            Tulemused on avaldatud {data.publishedSportCount} alal{" "}
            {data.sports.length}-st.
          </p>
        </div>
        <div className="report-actions">
          <Link
            className="secondary-button"
            href={`/api/events/${eventId}/awards/xlsx`}
          >
            Excel
          </Link>
          <Link
            className="primary-button"
            href={`/api/events/${eventId}/awards/pdf`}
          >
            PDF
          </Link>
        </div>
      </header>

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

      {showActivity ? (
        <AwardAccordion
          eventId={eventId}
          note={
            data.activityPublicationState === "hidden" ? undefined : "Avaldatud"
          }
          reviewKey="activity"
          reviewed={reviewedKeys.has("activity")}
          state={data.activityPublicationState}
          title="Kõige aktiivsemad osalejad"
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
          reviewed={reviewedKeys.has("valuable")}
          state={valuableState}
          title="Väärtuslikumad osalejad"
        >
          <p className="awards-missing-institutions">
            <strong>Puudu:</strong>{" "}
            {data.valuableParticipantMissingInstitutions.length
              ? data.valuableParticipantMissingInstitutions.join(", ")
              : "ei ole"}
          </p>
          {data.valuableParticipants.length ? (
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
            <p className="empty-state">Ükski kõrgkool ei ole valikut teinud.</p>
          )}
        </AwardAccordion>
      ) : null}

      <div className="awards-sport-list">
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
              reviewed={reviewedKeys.has(sport.id)}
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
      </div>
      {!showActivity && !showValuable && shownSports.length === 0 ? (
        <p className="data-panel empty-state">
          Valitud olekuga autasustamise tulemusi ei ole.
        </p>
      ) : null}
    </>
  );
}
