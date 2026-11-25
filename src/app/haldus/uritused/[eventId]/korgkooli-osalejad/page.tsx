import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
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
  const query = q.trim().toLocaleLowerCase("et");
  const visibleRows = data.rows.filter(
    (row) =>
      !query ||
      `${row.externalId ?? ""} ${row.fullName ?? ""}`
        .toLocaleLowerCase("et")
        .includes(query),
  );
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">MINU KÕRGKOOL</span>
          <h1>Kõrgkooli osalejad</h1>
          <p>
            {data.institutionName} · {data.rows.length} osalejat
          </p>
        </div>
        <Link
          className="secondary-button"
          href={`/api/events/${eventId}/representative-participants/xlsx`}
        >
          Laadi alla Excel
        </Link>
      </header>
      <section className="data-panel">
        <form
          className="inline-form representative-participant-search"
          method="get"
        >
          <label>
            Otsi nime või ID järgi
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Nimi või ID"
            />
          </label>
          <button className="secondary-button" type="submit">
            Otsi
          </button>
        </form>
        <div className="public-table-scroll">
          <table className="public-results-table school-participants-table">
            <colgroup>
              <col className="school-participants-id" />
              <col className="school-participants-name" />
              <col className="school-participants-sex" />
            </colgroup>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nimi</th>
                <th>Sugu</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row, index) => (
                <tr key={`${row.externalId ?? ""}-${index}`}>
                  <td>{row.externalId ?? ""}</td>
                  <td>{row.fullName ?? ""}</td>
                  <td>{row.sex ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visibleRows.length ? (
          <p>
            {query
              ? "Otsingule vastavaid osalejaid ei ole."
              : "Osalejaid ei ole veel lisatud."}
          </p>
        ) : null}
      </section>
    </>
  );
}
