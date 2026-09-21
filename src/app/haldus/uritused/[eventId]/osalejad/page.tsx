import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { institutions, participants } from "@/db/schema";
import { ParticipantImportForm } from "./import-form";
import { ParticipantRow } from "./participant-row";
import { ParticipantFilters } from "./participant-filters";

const PAGE_SIZE = 50;

export default async function ParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{
    q?: string;
    errors?: string;
    page?: string;
    sort?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventStaffAccess(eventId);
  const editable = access.role === "admin";
  const search = query.q?.trim() ?? "";
  const errorsOnly = query.errors === "1";
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const sort = new Set(["id_asc", "id_desc", "name_asc", "name_desc"]).has(
    query.sort ?? "",
  )
    ? query.sort!
    : "id_asc";
  const conditions = [eq(participants.eventId, eventId)];
  if (search)
    conditions.push(
      or(
        ilike(participants.externalId, `%${search}%`),
        ilike(participants.fullName, `%${search}%`),
      )!,
    );
  if (errorsOnly) conditions.push(eq(participants.hasImportError, true));
  const where = and(...conditions);
  const db = getDatabase();
  const numericId = sql<number>`case when coalesce(${participants.externalId}, '') ~ '^[0-9]+$' then ${participants.externalId}::numeric end`;
  const numericBucket = sql<number>`case when coalesce(${participants.externalId}, '') ~ '^[0-9]+$' then 0 else 1 end`;
  const rowOrder =
    sort === "name_asc"
      ? [asc(participants.fullName), asc(participants.externalId)]
      : sort === "name_desc"
        ? [desc(participants.fullName), asc(participants.externalId)]
        : sort === "id_desc"
          ? [asc(numericBucket), desc(numericId), desc(participants.externalId)]
          : [asc(numericBucket), asc(numericId), asc(participants.externalId)];
  const [schoolList, [{ total }], rows] = await Promise.all([
    db
      .select({ id: institutions.id, name: institutions.name })
      .from(institutions)
      .where(eq(institutions.eventId, eventId))
      .orderBy(asc(institutions.name)),
    db.select({ total: count() }).from(participants).where(where),
    db
      .select({
        id: participants.id,
        externalId: participants.externalId,
        fullName: participants.fullName,
        sex: participants.sex,
        institutionId: participants.institutionId,
        institutionName: institutions.name,
        comment: participants.comment,
        hasImportError: participants.hasImportError,
        importErrors: participants.importErrors,
      })
      .from(participants)
      .leftJoin(institutions, eq(institutions.id, participants.institutionId))
      .where(where)
      .orderBy(...rowOrder)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>Osalejad</h1>
          <p>
            Alusandmed, mida kasutatakse registreeringutes, tulemustes ja
            arvestustes.
          </p>
        </div>
      </header>
      {editable ? (
        <section className="data-panel">
          <h2>Import</h2>
          <ParticipantImportForm eventId={eventId} />
        </section>
      ) : null}
      <section className="data-panel participants-panel">
        <ParticipantFilters
          initialSearch={search}
          initialErrorsOnly={errorsOnly}
          shown={rows.length}
          total={total}
        />
        <div className="participant-row participant-head">
          <Link
            href={`?q=${encodeURIComponent(search)}&errors=${errorsOnly ? "1" : ""}&sort=${sort === "id_asc" ? "id_desc" : "id_asc"}`}
          >
            ID {sort === "id_asc" ? "↑" : sort === "id_desc" ? "↓" : ""}
          </Link>
          <Link
            href={`?q=${encodeURIComponent(search)}&errors=${errorsOnly ? "1" : ""}&sort=${sort === "name_asc" ? "name_desc" : "name_asc"}`}
          >
            Nimi{" "}
            {sort === "name_asc" ? "↑" : sort === "name_desc" ? "↓" : ""}
          </Link>
          <span>Sugu</span>
          <span>Kõrgkool</span>
          <span>Kommentaar</span>
          <span>Olek</span>
          <span>Tegevus</span>
        </div>
        {rows.length ? (
          rows.map((participant) => (
            <ParticipantRow
              key={participant.id}
              eventId={eventId}
              participant={participant}
              schools={schoolList}
              editable={editable}
            />
          ))
        ) : (
          <p className="empty-row">Osalejaid ei leitud.</p>
        )}
        <nav className="pagination" aria-label="Leheküljed">
          <span>
            {total} osalejat · leht {page}/{pages}
          </span>
          <div>
            {page > 1 ? (
              <Link
                className="secondary-button"
                href={`?q=${encodeURIComponent(search)}&errors=${errorsOnly ? "1" : ""}&sort=${sort}&page=${page - 1}`}
              >
                Eelmine
              </Link>
            ) : null}
            {page < pages ? (
              <Link
                className="secondary-button"
                href={`?q=${encodeURIComponent(search)}&errors=${errorsOnly ? "1" : ""}&sort=${sort}&page=${page + 1}`}
              >
                Järgmine
              </Link>
            ) : null}
          </div>
        </nav>
      </section>
    </>
  );
}
