import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getRepresentativeOverview } from "@/representatives/overview";

function categoryLabel(category: "M" | "N" | "mixed") {
  return category === "M" ? "Mehed" : category === "N" ? "Naised" : "Kokku";
}

export default async function RepresentativeOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ institution?: string }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventStaffAccess(eventId);
  const data = await getRepresentativeOverview(eventId, query.institution);

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">LUGEMISVAADE</span>
          <h1>Esindaja vaade</h1>
          <p>
            Vaata kõrgkooli registreeringuid, limiite ja valitud väärtuslikemat
            osalejat.
          </p>
        </div>
      </header>
      <form className="data-panel representative-school-filter">
        <label>
          Kõrgkool
          <select
            name="institution"
            defaultValue={data.selectedInstitution?.id ?? ""}
          >
            {data.institutions.map((institution) => (
              <option key={institution.id} value={institution.id}>
                {institution.name}
              </option>
            ))}
          </select>
        </label>
        <button className="primary-button" type="submit">
          Näita
        </button>
        {access.role === "admin" && data.selectedInstitution ? (
          <Link
            className="secondary-button"
            href={`/api/events/${eventId}/participants/institution.xlsx?institutionId=${data.selectedInstitution.id}`}
          >
            Ekspordi osalejad Excelisse
          </Link>
        ) : null}
      </form>
      {!data.selectedInstitution ? (
        <section className="data-panel empty-state">Kõrgkoole ei ole.</section>
      ) : (
        <>
          <section className="data-panel representative-summary">
            <div>
              <span className="eyebrow">KÕRGKOOL</span>
              <h2>{data.selectedInstitution.name}</h2>
              <p>
                Esindajad:{" "}
                {data.representatives.length
                  ? data.representatives.map((item) => item.username).join(", ")
                  : "määramata"}
              </p>
            </div>
            <div className="selected-mvp">
              <span className="eyebrow">VÄÄRTUSLIKEM OSALEJA</span>
              {data.mvp ? (
                <>
                  <strong>{data.mvp.fullName}</strong>
                  <span>
                    {data.mvp.externalId} · {data.mvp.sex} ·{" "}
                    {data.mvp.institutionName}
                  </span>
                </>
              ) : (
                <strong>Väärtuslikem osaleja valimata</strong>
              )}
            </div>
          </section>
          <div className="representative-sport-list">
            {data.sports.map(({ sport, capacities, entries }) => (
              <section
                className="data-panel representative-sport-card"
                key={sport.id}
              >
                <header className="awards-section-heading">
                  <div>
                    <span className="module-number">
                      {String(sport.displayOrder).padStart(2, "0")}
                    </span>
                    <h2>{sport.name}</h2>
                  </div>
                  <div className="capacity-summary">
                    {capacities.map((capacity) => (
                      <span key={capacity.category}>
                        {categoryLabel(capacity.category)} {capacity.used}/
                        {capacity.maximum}
                      </span>
                    ))}
                  </div>
                </header>
                {entries.length ? (
                  <div className="representative-entry-list">
                    {entries.map(
                      ({ entry, resultStatus, registeredBy, members }) => (
                        <article key={entry.id}>
                          <div className="representative-entry-heading">
                            <div>
                              <strong>
                                {entry.teamName ?? "Individuaalosaleja"}
                              </strong>
                              <small>
                                {categoryLabel(entry.category)} · sisestas{" "}
                                {registeredBy ?? "tundmatu kasutaja"} · tulemus{" "}
                                {resultStatus === "missing" || !resultStatus
                                  ? "puudub"
                                  : resultStatus.toUpperCase()}
                              </small>
                            </div>
                            {entry.registrationWarningCodes.length ? (
                              <span className="warning-count">
                                {entry.registrationWarningCodes.length} hoiatust
                              </span>
                            ) : null}
                          </div>
                          <div className="result-member-table">
                            <div className="result-member-head">
                              <span>ID</span>
                              <span>Nimi</span>
                              <span>Sugu</span>
                              <span>Kõrgkool</span>
                            </div>
                            {members.map((member) => (
                              <div
                                className="result-member-item"
                                key={member.participantId}
                              >
                                <span>{member.externalId}</span>
                                <strong>{member.fullName}</strong>
                                <span>{member.sex}</span>
                                <span>{member.institutionName}</span>
                              </div>
                            ))}
                          </div>
                        </article>
                      ),
                    )}
                  </div>
                ) : (
                  <p className="empty-row">Registreeringuid ei ole.</p>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
