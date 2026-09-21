import { desc, eq } from "drizzle-orm";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, users } from "@/db/schema";

export default async function EventAuditPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventAdmin(eventId);
  const rows = await getDatabase()
    .select({
      id: auditLogs.id,
      createdAt: auditLogs.createdAt,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      username: users.username,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorUserId))
    .where(eq(auditLogs.eventId, eventId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(200);

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>Auditilogi</h1>
          <p>Viimased 200 üritusega seotud kriitilist muudatust.</p>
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
                    timeZone: "Europe/Tallinn",
                  }).format(row.createdAt)}
                </time>
                <span>{row.username ?? "Süsteem"}</span>
                <strong>{row.action}</strong>
                <span>
                  {row.entityType}
                  {row.entityId ? ` · ${row.entityId}` : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}
