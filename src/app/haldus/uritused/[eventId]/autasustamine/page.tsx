import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import {
  getAwardsData,
  sortAwardSports,
  type AwardPublicationState,
} from "@/awards/service";

function publicationLabel(state: AwardPublicationState) {
  return state === "final"
    ? "Lõplikud tulemused"
    : state === "preliminary"
      ? "Esialgsed tulemused"
      : "Tulemus puudub";
}

function categoryLabel(category: "M" | "N" | "mixed") {
  return category === "M"
    ? "Mehed"
    : category === "N"
      ? "Naised"
      : "Ühisarvestus";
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
    category?: string;
    sort?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  await requireEventStaffAccess(eventId);
  const data = await getAwardsData(eventId);
  if (!data) notFound();
  const selectedCategory = new Set(["M", "N", "mixed"]).has(
    query.category ?? "",
  )
    ? query.category
    : undefined;
  const selectedSort = query.sort === "updated" ? "updated" : "order";
  const shownSports = sortAwardSports(
    data.sports.filter((sport) => !query.sport || sport.id === query.sport),
    selectedSort,
  );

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

      <section className="data-panel awards-activity-section">
        <div className="awards-section-heading">
          <div>
            <span className="eyebrow">AKTIIVSUSAUHINNAD</span>
            <h2>Kõige aktiivsemad osalejad</h2>
          </div>
          <span className={`public-status ${data.activityPublicationState}`}>
            {publicationLabel(data.activityPublicationState)}
          </span>
        </div>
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
      </section>

      <form className="data-panel awards-filter">
        <label>
          Spordiala
          <select name="sport" defaultValue={query.sport ?? ""}>
            <option value="">Kõik spordialad</option>
            {data.sports.map((sport) => (
              <option key={sport.id} value={sport.id}>
                {sport.displayOrder}. {sport.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Järjestus
          <select name="sort" defaultValue={selectedSort}>
            <option value="order">Spordialade järjekord</option>
            <option value="updated">Viimati muudetud</option>
          </select>
        </label>
        <label>
          Arvestus
          <select name="category" defaultValue={selectedCategory ?? ""}>
            <option value="">Kõik arvestused</option>
            <option value="M">Mehed</option>
            <option value="N">Naised</option>
            <option value="mixed">Ühisarvestus</option>
          </select>
        </label>
        <button className="primary-button" type="submit">
          Filtreeri
        </button>
        {query.sport || selectedCategory || selectedSort === "updated" ? (
          <Link
            className="secondary-button"
            href={`/haldus/uritused/${eventId}/autasustamine`}
          >
            Tühjenda
          </Link>
        ) : null}
      </form>

      <div className="awards-sport-list">
        {shownSports.map((sport) => {
          const categories =
            sport.sexMode === "mixed"
              ? (["mixed"] as const)
              : (["M", "N"] as const);
          const shownCategories = categories.filter(
            (category) => !selectedCategory || category === selectedCategory,
          );
          return (
            <section className="data-panel award-sport-card" key={sport.id}>
              <header className="awards-section-heading">
                <div>
                  <span className="module-number">
                    {String(sport.displayOrder).padStart(2, "0")}
                  </span>
                  <h2>{sport.name}</h2>
                </div>
                <div className="award-publication-state">
                  <span className={`public-status ${sport.publicationState}`}>
                    {publicationLabel(sport.publicationState)}
                  </span>
                  <small>
                    {sport.publicationState === "hidden"
                      ? "Avaldamata"
                      : `Avaldatud – ${publicationTime(sport.publishedAt) ?? "aeg puudub"}`}
                  </small>
                </div>
              </header>
              {sport.publicationState === "hidden" ? (
                <p className="empty-state">Tulemus puudub</p>
              ) : shownCategories.length === 0 ? (
                <p className="empty-row">
                  Valitud arvestust sellel alal ei ole.
                </p>
              ) : (
                <div className="award-category-grid">
                  {shownCategories.map((category) => {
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
            </section>
          );
        })}
      </div>

      <section className="data-panel awards-activity-section awards-valuable-section">
        <div className="awards-section-heading">
          <div>
            <span className="eyebrow">VÄÄRTUSLIKEMAD OSALEJAD</span>
            <h2>Kõrgkoolide valikud</h2>
            <p>
              {data.valuableParticipants.length}/
              {data.valuableParticipantInstitutionCount} sisestatud
            </p>
            <p className="awards-missing-institutions">
              <strong>Puudu:</strong>{" "}
              {data.valuableParticipantMissingInstitutions.length
                ? data.valuableParticipantMissingInstitutions.join(", ")
                : "ei ole"}
            </p>
          </div>
          <span
            className={`public-status ${data.event.representativeAwardsLockedAt ? "final" : "preliminary"}`}
          >
            {data.event.representativeAwardsLockedAt
              ? "Avalik"
              : "Sisestamisel"}
          </span>
        </div>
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
      </section>
    </>
  );
}
