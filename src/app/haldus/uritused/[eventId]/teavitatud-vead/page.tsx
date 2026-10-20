import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  resultErrorReports,
  sports,
  systemIssueArchives,
} from "@/db/schema";
import { loadSystemIssues, staffEventIds } from "@/issues/system-issues";
import {
  resolveSystemIssueAction,
  updateResultErrorReportAction,
} from "./actions";

export default async function ReportedErrorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ vaade?: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventStaffAccess(eventId);
  const { vaade } = await searchParams;
  const base = `/haldus/uritused/${eventId}/teavitatud-vead`;
  const db = getDatabase();
  const eventIds = await staffEventIds(access.user);
  const [issues, archives, [reportCount]] = await Promise.all([
    loadSystemIssues(eventIds),
    eventIds.length
      ? db
          .select()
          .from(systemIssueArchives)
          .where(inArray(systemIssueArchives.eventId, eventIds))
      : [],
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(resultErrorReports)
      .where(
        and(
          eq(resultErrorReports.eventId, eventId),
          isNull(resultErrorReports.resolvedAt),
        ),
      ),
  ]);
  const archivedKeys = new Set(archives.map((row) => row.issueKey));
  const open = issues.filter(
    (issue) => !issue.sourceResolvedAt && !archivedKeys.has(issue.key),
  );
  const tabs = (
    <nav aria-label="Lahenduse ootel vaated" className="tab-nav">
      <Link
        className={vaade === "susteem" ? "secondary-button" : "primary-button"}
        href={base}
      >
        Teavitatud vead ({reportCount.count})
      </Link>
      <Link
        className={vaade === "susteem" ? "primary-button" : "secondary-button"}
        href={`${base}?vaade=susteem`}
      >
        Süsteemi veateated ({open.length})
      </Link>
    </nav>
  );
  if (vaade === "susteem") {
    const eventNames = eventIds.length
      ? await db
          .select({ id: events.id, name: events.name })
          .from(events)
          .where(inArray(events.id, eventIds))
      : [];
    const eventNameById = new Map(eventNames.map((row) => [row.id, row.name]));
    const currentByKey = new Map(issues.map((issue) => [issue.key, issue]));
    const resolved = [
      ...archives.map((row) => ({
        key: row.issueKey,
        eventId: row.eventId,
        sportId: row.sportId,
        source: row.source,
        title: row.title,
        description: row.description,
        href: row.href,
        sourceResolvedAt: row.resolvedAt,
        eventName: eventNameById.get(row.eventId) ?? "Üritus",
        sportName: currentByKey.get(row.issueKey)?.sportName ?? null,
      })),
      ...issues.filter(
        (issue) => issue.sourceResolvedAt && !archivedKeys.has(issue.key),
      ),
    ];
    const renderIssues = (items: typeof open, archived = false) => (
      <div className="result-error-report-list">
        {items.map((issue) => (
          <article
            className="data-panel result-error-report system-issue"
            key={issue.key}
          >
            <div className="result-error-report-heading">
              <strong>{issue.title}</strong>
              <span className={archived ? "inline-success" : "status-warning"}>
                {archived ? "Arhiivis" : "Lahenduse ootel"}
              </span>
            </div>
            <p>
              <strong>Üritus:</strong> {issue.eventName}
              {issue.sportName ? ` · ${issue.sportName}` : ""}
            </p>
            <p>{issue.description}</p>
            <div className="system-issue-actions">
              <Link className="secondary-button" href={issue.href}>
                Ava seotud koht
              </Link>
              {!archived ? (
                <form action={resolveSystemIssueAction}>
                  <input name="eventId" type="hidden" value={eventId} />
                  <input name="issueKey" type="hidden" value={issue.key} />
                  <button className="primary-button" type="submit">
                    Lahenda
                  </button>
                </form>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    );
    return (
      <div className="page-stack reported-errors-page">
        <header className="page-header">
          <span className="eyebrow">HALDUS</span>
          <h1>Lahenduse ootel</h1>
          <p>{open.length} süsteemi veateadet</p>
        </header>
        {tabs}
        {open.length ? (
          renderIssues(open)
        ) : (
          <section className="data-panel">
            <p>Lahenduse ootel süsteemi veateateid ei ole.</p>
          </section>
        )}
        <details className="resolved-error-reports">
          <summary>Arhiiv ({resolved.length})</summary>
          {resolved.length ? (
            renderIssues(resolved, true)
          ) : (
            <p>Arhiiv on tühi.</p>
          )}
        </details>
      </div>
    );
  }
  const reports = await db
    .select({
      id: resultErrorReports.id,
      sportName: sports.name,
      participantExternalId: resultErrorReports.participantExternalId,
      problem: resultErrorReports.problem,
      internalNote: resultErrorReports.internalNote,
      createdAt: resultErrorReports.createdAt,
      resolvedAt: resultErrorReports.resolvedAt,
    })
    .from(resultErrorReports)
    .leftJoin(sports, eq(sports.id, resultErrorReports.sportId))
    .where(eq(resultErrorReports.eventId, eventId))
    .orderBy(
      asc(
        sql`case when ${resultErrorReports.resolvedAt} is null then 0 else 1 end`,
      ),
      desc(resultErrorReports.createdAt),
    );
  const openReports = reports.filter((report) => !report.resolvedAt);
  const resolvedReports = reports.filter((report) => report.resolvedAt);
  const numberById = new Map(
    [...reports]
      .sort(
        (left, right) =>
          left.createdAt.getTime() - right.createdAt.getTime() ||
          left.id.localeCompare(right.id),
      )
      .map((report, index) => [report.id, index + 1]),
  );
  const renderReports = (items: typeof reports) => (
    <div className="result-error-report-list">
      {items.map((report) => (
        <article className="data-panel result-error-report" key={report.id}>
          <div className="result-error-report-heading">
            <div className="result-error-report-meta">
              <span className="result-error-number">
                #{numberById.get(report.id)}
              </span>
              <time dateTime={report.createdAt.toISOString()}>
                {new Intl.DateTimeFormat("et-EE", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Europe/Tallinn",
                }).format(report.createdAt)}
              </time>
            </div>
            <span
              className={
                report.resolvedAt ? "inline-success" : "status-warning"
              }
            >
              {report.resolvedAt ? "Lahendatud" : "Lahendamata"}
            </span>
          </div>
          <dl className="result-error-fields">
            <div>
              <dt>Teema:</dt>
              <dd>{report.sportName ?? "Üldine"}</dd>
            </div>
            <div className="result-error-problem">
              <dt>Vea sisu:</dt>
              <dd>{report.problem}</dd>
            </div>
            <div>
              <dt>Teate esitaja:</dt>
              <dd>{report.participantExternalId}</dd>
            </div>
          </dl>
          <form
            action={updateResultErrorReportAction}
            className="result-error-note-form"
          >
            <input name="eventId" type="hidden" value={eventId} />
            <input name="reportId" type="hidden" value={report.id} />
            <details className="result-error-note-details">
              <summary>
                Lisainfo endale{report.internalNote ? " · lisatud" : ""}
              </summary>
              <textarea
                aria-label="Lisainfo endale"
                defaultValue={report.internalNote}
                maxLength={4000}
                name="internalNote"
                rows={2}
              />
              <button
                className="secondary-button"
                name="intent"
                type="submit"
                value="save"
              >
                Salvesta lisainfo
              </button>
            </details>
            {!report.resolvedAt ? (
              <button
                className="primary-button result-error-resolve-button"
                name="intent"
                type="submit"
                value="resolve"
              >
                Märgi lahendatuks
              </button>
            ) : null}
          </form>
        </article>
      ))}
    </div>
  );

  return (
    <div className="page-stack reported-errors-page">
      <header className="page-header">
        <span className="eyebrow">TULEMUSED</span>
        <h1>Lahenduse ootel</h1>
        <p>{openReports.length} lahendamata teadet</p>
      </header>
      {tabs}
      {openReports.length === 0 ? (
        <section className="data-panel">
          <p>Lahendamata veateateid ei ole.</p>
        </section>
      ) : (
        renderReports(openReports)
      )}
      <details className="resolved-error-reports">
        <summary>Lahendatud vead ({resolvedReports.length})</summary>
        {resolvedReports.length === 0 ? (
          <p>Lahendatud veateateid ei ole.</p>
        ) : (
          renderReports(resolvedReports)
        )}
      </details>
    </div>
  );
}
