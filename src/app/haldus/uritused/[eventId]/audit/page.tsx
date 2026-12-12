import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import { auditActorLabel } from "@/auth/account-deletion";
import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, users } from "@/db/schema";
import { auditActionLabel, auditEntityLabel } from "./labels";

const PAGE_SIZE = 50;

export default async function EventAuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  await requireEventStaffAccess(eventId);
  const db = getDatabase();
  const [{ total }] = await db
    .select({ total: count() })
    .from(auditLogs)
    .where(eq(auditLogs.eventId, eventId));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const requestedPage = Number(query.page ?? 1);
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(Math.max(1, requestedPage), pages)
    : 1;
  const rows = await db
    .select({
      id: auditLogs.id,
      createdAt: auditLogs.createdAt,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      username: users.username,
      metadata: auditLogs.metadata,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorUserId))
    .where(eq(auditLogs.eventId, eventId))
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return (
    <>
      <header className="page-header">
        <div>
          <EventPageEyebrow current="Auditilogi">ÜRITUS</EventPageEyebrow>
          <h1>Auditilogi</h1>
          <p>Üritusega seotud muudatused, uuemad kirjed eespool.</p>
        </div>
      </header>
      <section className="data-panel">
        <div className="simple-table audit-table">
          <div className="simple-table-row audit-table-row simple-table-head">
            <span>Aeg</span>
            <span>Kasutaja</span>
            <span>Tegevus</span>
            <span>Objekt</span>
          </div>
          {rows.length === 0 ? (
            <p className="muted-text">Auditikirjeid ei ole.</p>
          ) : (
            rows.map((row) => (
              <div className="simple-table-row audit-table-row" key={row.id}>
                <time>
                  {new Intl.DateTimeFormat("et-EE", {
                    dateStyle: "short",
                    timeStyle: "medium",
                    hourCycle: "h23",
                    timeZone: "Europe/Tallinn",
                  }).format(row.createdAt)}
                </time>
                <span>{auditActorLabel(row.username, row.metadata)}</span>
                <strong>{auditActionLabel(row.action)}</strong>
                <span>
                  {auditEntityLabel(row.entityType)}
                  {row.entityId ? ` · ${row.entityId}` : ""}
                </span>
              </div>
            ))
          )}
        </div>
        {total > 0 ? (
          <nav
            className="pagination audit-pagination"
            aria-label="Auditilogi lehed"
          >
            <span>
              Kirjed {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, total)} / {total} · leht {page}/
              {pages}
            </span>
            <div>
              {page > 1 ? (
                <Link className="secondary-button" href={`?page=${page - 1}`}>
                  Uuemad
                </Link>
              ) : null}
              {page < pages ? (
                <Link className="secondary-button" href={`?page=${page + 1}`}>
                  Vanemad
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </>
  );
}
