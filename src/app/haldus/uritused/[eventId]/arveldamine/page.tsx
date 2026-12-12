import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { DashboardAutoRefresh } from "@/app/dashboard/[slug]/dashboard-auto-refresh";
import { requireEventAccess } from "@/auth/session";
import { formatBillingAmount as euro } from "@/billing/money";
import { getBillingOverview, type BillingSchool } from "@/billing/overview";
import { getDatabase } from "@/db/client";
import { events, institutions, representativeAssignments } from "@/db/schema";
import { BillingPaymentForm, BillingPricesForm } from "./forms";
import { BillingSchoolRows } from "./school-rows";
import "./billing.css";

function SportCosts({
  title,
  unit,
  lines,
}: {
  title: string;
  unit: string;
  lines: BillingSchool["individual"];
}) {
  return (
    <section>
      <h3>{title}</h3>
      {lines.length ? (
        <table className="billing-detail-table">
          <thead>
            <tr>
              <th scope="col">Ala</th>
              <th scope="col">{unit}</th>
              <th scope="col">Ühikuhind</th>
              <th scope="col">Summa</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id}>
                <th scope="row">{line.name}</th>
                <td>{line.quantity}</td>
                <td>
                  {line.priceCents === null
                    ? "Määramata"
                    : euro(line.priceCents)}
                </td>
                <td>
                  {line.totalCents === null ? "—" : euro(line.totalCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Registreeringuid ei ole.</p>
      )}
    </section>
  );
}

function SchoolDetails({ school }: { school: BillingSchool }) {
  return (
    <div className="billing-detail-grid">
      <section>
        <h3>Majutus</h3>
        {school.lodging.length ? (
          <table className="billing-detail-table">
            <thead>
              <tr>
                <th scope="col">Majutuskoht</th>
                <th scope="col">Toad</th>
                <th scope="col">Summa</th>
              </tr>
            </thead>
            <tbody>
              {school.lodging.map((line) => (
                <tr key={line.id}>
                  <th scope="row">{line.unit}</th>
                  <td>
                    {line.rooms.join(", ") || "—"}
                    {line.wantsThursday ? (
                      <small>Neljapäev lisatud</small>
                    ) : null}
                    {line.extraBeds ? (
                      <small>Lisavoodeid {line.extraBeds}</small>
                    ) : null}
                  </td>
                  <td>{euro(line.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Majutust ei ole määratud.</p>
        )}
      </section>
      <SportCosts
        title="Individuaalalad"
        unit="Inimesi"
        lines={school.individual}
      />
      <SportCosts title="Võistkonnaalad" unit="Tiime" lines={school.team} />
    </div>
  );
}

export default async function BillingPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  const isAdmin = access.role === "admin";
  if (!isAdmin && access.role !== "representative") notFound();
  const [event] = await getDatabase()
    .select({
      id: events.id,
      lodgingEnabled: events.lodgingEnabled,
      representativeBillingEnabled: events.representativeBillingEnabled,
      individualBillingPriceCents: events.individualBillingPriceCents,
      teamBillingPriceCents: events.teamBillingPriceCents,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();

  let schoolId: string | undefined;
  if (!isAdmin) {
    if (!event.representativeBillingEnabled) notFound();
    const [assignment] = await getDatabase()
      .select({ schoolId: institutions.schoolId })
      .from(representativeAssignments)
      .innerJoin(
        institutions,
        eq(institutions.id, representativeAssignments.institutionId),
      )
      .where(
        and(
          eq(representativeAssignments.userId, access.user.id),
          eq(representativeAssignments.eventId, eventId),
          eq(institutions.eventId, eventId),
        ),
      )
      .limit(1);
    if (!assignment) notFound();
    schoolId = assignment.schoolId;
  }
  const { schools, eventSports, commonPrices, registrationsWithoutSchool } =
    await getBillingOverview(event, schoolId);
  return (
    <div className="event-billing">
      <DashboardAutoRefresh />
      <header className="page-header">
        <div>
          <EventPageEyebrow current="Arveldamine">ÜRITUS</EventPageEyebrow>
          <h1>Arveldamine</h1>
        </div>
      </header>
      {isAdmin ? (
        <details className="data-panel billing-price-panel">
          <summary>Alade hinnad</summary>
          <div className="billing-prices-grid">
            {(["individual", "team"] as const).map((sportForm) => (
              <BillingPricesForm
                key={`${sportForm}-${commonPrices[sportForm]}`}
                eventId={eventId}
                sportForm={sportForm}
                commonPrice={commonPrices[sportForm]}
                sports={eventSports.filter((sport) => sport.form === sportForm)}
              />
            ))}
          </div>
        </details>
      ) : null}
      <section className="data-panel">
        <h2>{isAdmin ? "Kõrgkoolide arveldus" : "Kõrgkooli arveldus"}</h2>
        {isAdmin && registrationsWithoutSchool > 0 ? (
          <p>
            Arvestusest puudub {registrationsWithoutSchool} registreeringut,
            millel pole ürituse kõrgkooli.
          </p>
        ) : null}
        {schools.length ? (
          <div className="billing-table-scroll">
            <table className="billing-table">
              <thead>
                <tr>
                  <th scope="col">Kõrgkool</th>
                  <th scope="col">Majutus</th>
                  <th scope="col">Individuaalalad</th>
                  <th scope="col">Võistkonnaalad</th>
                  <th scope="col">Hetkeseis</th>
                  <th scope="col">Laekunud (€)</th>
                  <th scope="col">Vahe</th>
                </tr>
              </thead>
              {schools.map((school) => (
                <BillingSchoolRows
                  key={school.id}
                  name={school.name}
                  details={<SchoolDetails school={school} />}
                >
                  <td>
                    {euro(school.lodgingCents)}
                    <small>
                      Tube{" "}
                      {school.lodging.reduce(
                        (sum, line) => sum + line.rooms.length,
                        0,
                      )}
                    </small>
                  </td>
                  <td>
                    {euro(school.individualCents)}
                    <small>
                      Osalusi{" "}
                      {school.individual.reduce(
                        (sum, line) => sum + line.quantity,
                        0,
                      )}
                    </small>
                  </td>
                  <td>
                    {euro(school.teamCents)}
                    <small>
                      Tiime{" "}
                      {school.team.reduce(
                        (sum, line) => sum + line.quantity,
                        0,
                      )}
                    </small>
                  </td>
                  <td>
                    <strong>{euro(school.totalCents)}</strong>
                    {school.incomplete ? (
                      <small>Osa hindu määramata</small>
                    ) : null}
                  </td>
                  <td>
                    {isAdmin ? (
                      <BillingPaymentForm
                        key={school.receivedCents}
                        eventId={eventId}
                        schoolId={school.id}
                        schoolName={school.name}
                        receivedCents={school.receivedCents}
                      />
                    ) : (
                      euro(school.receivedCents)
                    )}
                  </td>
                  <td>
                    {school.incomplete ? (
                      "—"
                    ) : school.balanceCents === 0 ? (
                      "Tasakaalus"
                    ) : (
                      <>
                        <strong>{euro(Math.abs(school.balanceCents))}</strong>
                        <small>
                          {school.balanceCents > 0 ? "Tasuda" : "Üle makstud"}
                        </small>
                      </>
                    )}
                  </td>
                </BillingSchoolRows>
              ))}
            </table>
          </div>
        ) : (
          <p>Üritusele pole kõrgkoole lisatud.</p>
        )}
      </section>
    </div>
  );
}
