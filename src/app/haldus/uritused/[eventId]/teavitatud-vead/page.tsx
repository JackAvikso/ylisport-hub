import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { assertCan, can } from "@/auth/permissions";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import Link from "next/link";
import { AppSelect } from "@/components/app-select";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  resultErrorReports,
  sports,
  systemIssueArchives,
} from "@/db/schema";
import { loadSystemIssues, systemIssueSubject } from "@/issues/system-issues";
import { resolveSystemIssueAction } from "./actions";
import { ReportedErrorNoteForm } from "./reported-error-note-form";

export default async function ReportedErrorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    vaade?: string;
    liik?: string;
    spordiala?: string;
    jarjestus?: string;
  }>;
}) {
  const { eventId } = await params;
  const access = await requireEventStaffAccess(eventId);
  assertCan(access.role, "issue:view");
  const canManage = can(access.role, "issue:manage");
  const { vaade, liik, spordiala, jarjestus } = await searchParams;
  const base = `/haldus/uritused/${eventId}/teavitatud-vead`;
  const db = getDatabase();
  const [issues, archives, [reportCount]] = await Promise.all([
    loadSystemIssues([eventId]),
    db
      .select()
      .from(systemIssueArchives)
      .where(eq(systemIssueArchives.eventId, eventId)),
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
    <nav
      aria-label="Lahenduse ootel vaated"
      className="report-tabs awards-view-tabs reported-errors-tabs"
    >
      <Link
        aria-current={vaade === "susteem" ? undefined : "page"}
        className={vaade === "susteem" ? undefined : "active"}
        href={base}
      >
        Teavitatud vead ({reportCount.count})
      </Link>
      <Link
        aria-current={vaade === "susteem" ? "page" : undefined}
        className={vaade === "susteem" ? "active" : undefined}
        href={`${base}?vaade=susteem`}
      >
        Süsteemi veateated ({open.length})
      </Link>
    </nav>
  );
  if (vaade === "susteem") {
    const [eventNames, eventSports] = await Promise.all([
      db
        .select({ id: events.id, name: events.name })
        .from(events)
        .where(eq(events.id, eventId)),
      db
        .select({ id: sports.id, name: sports.name })
        .from(sports)
        .where(eq(sports.eventId, eventId))
        .orderBy(asc(sports.displayOrder)),
    ]);
    const eventNameById = new Map(eventNames.map((row) => [row.id, row.name]));
    const sportNameById = new Map(eventSports.map((row) => [row.id, row.name]));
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
        sportName:
          (row.sportId && sportNameById.get(row.sportId)) ??
          currentByKey.get(row.issueKey)?.sportName ??
          null,
      })),
      ...issues.filter(
        (issue) => issue.sourceResolvedAt && !archivedKeys.has(issue.key),
      ),
    ];
    const sourceLabels: Record<string, string> = {
      registration: "Registreering",
      duplicate: "Topeltosalus",
      "participant-import": "Osalejate import",
      "result-import": "Tulemuste import",
    };
    const sources = [
      ...new Set([...open, ...resolved].map((issue) => issue.source)),
    ].sort((left, right) =>
      (sourceLabels[left] ?? left).localeCompare(
        sourceLabels[right] ?? right,
        "et",
      ),
    );
    const filterAndSort = (items: typeof open) => {
      const filtered = items.filter(
        (issue) =>
          (!liik || issue.source === liik) &&
          (!spordiala ||
            (spordiala === "general"
              ? !issue.sportId
              : issue.sportId === spordiala)),
      );
      if (
        jarjestus === "sport" ||
        jarjestus === "title" ||
        jarjestus === "type"
      ) {
        filtered.sort((left, right) => {
          const leftValue =
            jarjestus === "sport"
              ? (left.sportName ?? "Üldine")
              : jarjestus === "type"
                ? (sourceLabels[left.source] ?? left.source)
                : left.title;
          const rightValue =
            jarjestus === "sport"
              ? (right.sportName ?? "Üldine")
              : jarjestus === "type"
                ? (sourceLabels[right.source] ?? right.source)
                : right.title;
          return (
            leftValue.localeCompare(rightValue, "et") ||
            left.key.localeCompare(right.key)
          );
        });
      }
      return filtered;
    };
    const visibleOpen = filterAndSort(open);
    const visibleResolved = filterAndSort(resolved);
    const renderIssues = (items: typeof open, archived = false) => (
      <div className="result-error-report-list">
        {items.map((issue) => {
          const subject = systemIssueSubject(issue);
          return (
            <article
              className="data-panel result-error-report system-issue"
              key={issue.key}
            >
              <div className="result-error-report-heading">
                <strong>{issue.title}</strong>
                <span
                  className={archived ? "inline-success" : "status-warning"}
                >
                  {archived ? "Arhiivis" : "Lahenduse ootel"}
                </span>
              </div>
              <p>
                <strong>Üritus:</strong> {issue.eventName}
                {issue.sportName ? ` · ${issue.sportName}` : ""}
              </p>
              <p>
                <strong>{subject.label}:</strong> {subject.detail}
              </p>
              <div className="system-issue-actions">
                <Link className="secondary-button" href={issue.href}>
                  Ava seotud koht
                </Link>
                {!archived && canManage ? (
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
          );
        })}
      </div>
    );
    return (
      <div className="page-stack reported-errors-page">
        <header className="page-header">
          <div>
            <EventPageEyebrow current="Lahenduse ootel">
              HALDUS
            </EventPageEyebrow>
            <h1>Lahenduse ootel</h1>
          </div>
          <p>{open.length} süsteemi veateadet</p>
        </header>
        {tabs}
        <form className="system-issue-filters" method="get">
          <input name="vaade" type="hidden" value="susteem" />
          <label>
            Liik
            <AppSelect name="liik" defaultValue={liik ?? ""}>
              <option value="">Kõik liigid</option>
              {sources.map((source) => (
                <option key={source} value={source}>
                  {sourceLabels[source] ?? source}
                </option>
              ))}
            </AppSelect>
          </label>
          <label>
            Spordiala
            <AppSelect name="spordiala" defaultValue={spordiala ?? ""}>
              <option value="">Kõik spordialad</option>
              <option value="general">Üldised teated</option>
              {eventSports.map((sport) => (
                <option key={sport.id} value={sport.id}>
                  {sport.name}
                </option>
              ))}
            </AppSelect>
          </label>
          <label>
            Järjestus
            <AppSelect name="jarjestus" defaultValue={jarjestus ?? ""}>
              <option value="">Vaikimisi</option>
              <option value="sport">Spordiala A–Ü</option>
              <option value="type">Liik A–Ü</option>
              <option value="title">Veateade A–Ü</option>
            </AppSelect>
          </label>
          <button className="primary-button" type="submit">
            Filtreeri
          </button>
        </form>
        {visibleOpen.length ? (
          renderIssues(visibleOpen)
        ) : (
          <section className="data-panel">
            <p>Valitud filtritele vastavaid süsteemi veateateid ei ole.</p>
          </section>
        )}
        <details className="resolved-error-reports">
          <summary>Arhiiv ({resolved.length})</summary>
          {visibleResolved.length ? (
            renderIssues(visibleResolved, true)
          ) : (
            <p>Valitud filtritele vastavaid arhiveeritud teateid ei ole.</p>
          )}
        </details>
      </div>
    );
  }
  const reports = await db
    .select({
      id: resultErrorReports.id,
      sportId: resultErrorReports.sportId,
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
  const topics = [
    ...new Map(
      reports.map((report) => [
        report.sportId ?? "general",
        report.sportName ?? "Üldine",
      ]),
    ).entries(),
  ];
  const filteredReports = reports.filter(
    (report) => !spordiala || (report.sportId ?? "general") === spordiala,
  );
  const openReports = filteredReports.filter((report) => !report.resolvedAt);
  const resolvedReports = filteredReports.filter((report) => report.resolvedAt);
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
        <article
          className="data-panel result-error-report reported-error-card"
          key={report.id}
        >
          <div className="result-error-report-heading">
            <div className="result-error-report-meta">
              <span className="result-error-number">
                #{numberById.get(report.id)}
              </span>
              <time dateTime={report.createdAt.toISOString()}>
                {new Intl.DateTimeFormat("et-EE", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  hourCycle: "h23",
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
            {report.internalNote ? (
              <div>
                <dt>Lisainfo endale:</dt>
                <dd className="result-error-note-preview">
                  {report.internalNote}
                </dd>
              </div>
            ) : null}
          </dl>
          {canManage && (
            <ReportedErrorNoteForm
              eventId={eventId}
              internalNote={report.internalNote}
              reportId={report.id}
              resolved={Boolean(report.resolvedAt)}
            />
          )}
        </article>
      ))}
    </div>
  );

  return (
    <div className="page-stack reported-errors-page">
      <header className="page-header">
        <div>
          <EventPageEyebrow current="Lahenduse ootel">
            TULEMUSED
          </EventPageEyebrow>
          <h1>Lahenduse ootel</h1>
        </div>
        <p>{openReports.length} lahendamata teadet</p>
      </header>
      {tabs}
      <form className="system-issue-filters" method="get">
        <label>
          Teema
          <AppSelect name="spordiala" defaultValue={spordiala ?? ""}>
            <option value="">Kõik teemad</option>
            {topics.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </AppSelect>
        </label>
        <button className="secondary-button" type="submit">
          Filtreeri
        </button>
      </form>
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
