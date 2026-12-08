import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getRepresentativeResults } from "@/representatives/results";

export default async function RepresentativeResultsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role !== "representative") notFound();
  const data = await getRepresentativeResults(eventId, access.user.id);
  if (!data) notFound();
  const sports = [...new Set(data.rows.map((row) => row.sportId))];
  const stageNamesBySport = new Map(
    data.rows.map((row) => [
      row.sportId,
      row.combinedStages?.map((stage) => stage.name) ?? [],
    ]),
  );
  return (
    <>
      <header className="page-header representative-results-page">
        <div>
          <h1>Tulemused</h1>
          <p>Oma kõrgkooli avaldatud esialgsed ja lõplikud tulemused.</p>
        </div>
        <Link
          className="primary-button"
          href={`/api/events/${eventId}/representative-results/xlsx`}
        >
          Laadi alla oma kõrgkooli tulemused
        </Link>
      </header>
      {sports.length ? (
        sports.map((sportId) => (
          <details
            className="data-panel representative-results-accordion"
            key={sportId}
          >
            <summary>
              <strong>
                {data.rows.find((row) => row.sportId === sportId)?.sportName}
              </strong>
              <span className="representative-results-count">
                {data.rows.filter((row) => row.sportId === sportId).length}{" "}
                tulemust
              </span>
            </summary>
            {[
              ...new Set(
                data.rows
                  .filter((row) => row.sportId === sportId)
                  .map((row) => row.category),
              ),
            ].map((category) => (
              <section
                className="representative-result-category"
                key={category}
              >
                <h2>{category}</h2>
                <div className="public-table-scroll">
                  <table className="public-results-table">
                    <thead>
                      <tr>
                        <th>Koht</th>
                        <th>Arvestus</th>
                        <th>
                          {data.rows.find((row) => row.sportId === sportId)
                            ?.sportForm === "individual"
                            ? "Osaleja"
                            : "Võistkond / osaleja"}
                        </th>
                        {stageNamesBySport.get(sportId)?.map((name, index) => (
                          <th key={index}>{name}</th>
                        ))}
                        <th>Tulemus</th>
                        <th>Olek</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows
                        .filter(
                          (row) =>
                            row.sportId === sportId &&
                            row.category === category,
                        )
                        .map((row, index) => (
                          <tr key={index}>
                            <td>{row.place}</td>
                            <td>{row.category}</td>
                            <td>
                              {row.teamName ? (
                                <>
                                  <strong>{row.teamName}</strong>
                                  <br />
                                  {row.participants}
                                </>
                              ) : (
                                row.participants
                              )}
                            </td>
                            {row.combinedStages?.map((stage, index) => (
                              <td key={index}>{stage.result}</td>
                            ))}
                            <td>
                              {row.pointSegments.length ? (
                                <>
                                  <small>
                                    {row.pointSegments
                                      .map(
                                        (value, segmentIndex) =>
                                          `${segmentIndex + 1}: ${value ?? "–"}`,
                                      )
                                      .join(" · ")}
                                  </small>
                                  <br />
                                </>
                              ) : null}
                              {row.result}
                            </td>
                            <td>{row.publication}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </details>
        ))
      ) : (
        <p className="data-panel empty-state">
          Avaldatud tulemusi veel ei ole.
        </p>
      )}
    </>
  );
}
