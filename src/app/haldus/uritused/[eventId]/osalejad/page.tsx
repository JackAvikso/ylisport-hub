import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { institutions, participants } from "@/db/schema";
import { ParticipantImportForm } from "./import-form";
import { ParticipantCreateForm } from "./create-form";
import { ParticipantRow } from "./participant-row";
import { participantSearchCondition } from "@/participants/search-sql";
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
    all?: string;
    form?: string;
    school?: string;
  }>;
}) {
  const { eventId } = await params;
  const query = await searchParams;
  const access = await requireEventStaffAccess(eventId);
  const editable = access.role === "admin";
  const search = query.q?.trim() ?? "";
  const errorsOnly = query.errors === "1";
  const showAll = query.all === "1";
  const selectedForm =
    editable && (query.form === "create" || query.form === "import")
      ? query.form
      : null;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const sort = new Set(["id_asc", "id_desc", "name_asc", "name_desc"]).has(
    query.sort ?? "",
  )
    ? query.sort!
    : "id_asc";
  const conditions = [eq(participants.eventId, eventId)];
  if (search) conditions.push(participantSearchCondition(search));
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
  function listHref({
    nextSort = sort,
    nextPage,
    all = showAll,
    form = selectedForm,
  }: {
    nextSort?: string;
    nextPage?: number;
    all?: boolean;
    form?: "create" | "import" | null;
  } = {}) {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (errorsOnly) params.set("errors", "1");
    if (nextSort !== "id_asc") params.set("sort", nextSort);
    if (all) params.set("all", "1");
    else if (nextPage && nextPage > 1) params.set("page", String(nextPage));
    if (form) params.set("form", form);
    const suffix = params.toString();
    return suffix ? `?${suffix}` : "?";
  }
  const participantRows = () =>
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
      .orderBy(...rowOrder);
  const usedNumbers = await db
    .select({ value: participants.externalId })
    .from(participants)
    .where(eq(participants.eventId, eventId));
  const occupied = new Set(usedNumbers.map((row) => Number(row.value)));
  let suggestedNumber = 1;
  while (occupied.has(suggestedNumber)) suggestedNumber++;
  const [schoolList, [{ total }], rows] = await Promise.all([
    db
      .select({ id: institutions.id, name: institutions.name })
      .from(institutions)
      .where(eq(institutions.eventId, eventId))
      .orderBy(asc(institutions.name)),
    db.select({ total: count() }).from(participants).where(where),
    showAll
      ? participantRows()
      : participantRows()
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
        <div className="header-actions">
          <a
            className="secondary-button"
            href={`/api/events/${eventId}/participants/xlsx`}
          >
            Ekspordi kõik osalejad
          </a>
          <a
            className="secondary-button"
            href={`/api/events/${eventId}/participants/template`}
          >
            Laadi näidisfail
          </a>
        </div>
      </header>
      {editable ? (
        <nav
          className="participant-form-actions"
          aria-label="Osalejate lisamine"
        >
          <Link
            className={
              selectedForm === "create" ? "primary-button" : "secondary-button"
            }
            href={listHref({
              form: selectedForm === "create" ? null : "create",
            })}
          >
            Lisa osaleja
          </Link>
          <Link
            className={
              selectedForm === "import" ? "primary-button" : "secondary-button"
            }
            href={listHref({
              form: selectedForm === "import" ? null : "import",
            })}
          >
            Impordi osalejad
          </Link>
        </nav>
      ) : null}
      {selectedForm === "create" ? (
        <section className="data-panel participant-create-panel">
          <h2>Lisa osaleja</h2>
          <p>Sisesta osaleja andmed ja vali vaba ID number.</p>
          <ParticipantCreateForm
            eventId={eventId}
            schools={schoolList}
            suggestedNumber={suggestedNumber}
          />
        </section>
      ) : null}
      {selectedForm === "import" ? (
        <section className="data-panel">
          <h2>Import</h2>
          <ParticipantImportForm
            eventId={eventId}
            schools={schoolList}
            selectedSchoolId={query.school}
          />
        </section>
      ) : null}
      <section
        className={`data-panel participants-panel${showAll ? " show-all" : ""}`}
      >
        <ParticipantFilters
          eventId={eventId}
          initialSearch={search}
          initialErrorsOnly={errorsOnly}
          shown={rows.length}
          total={total}
        />
        <div className="participant-row participant-head">
          <Link
            href={listHref({
              nextSort: sort === "id_asc" ? "id_desc" : "id_asc",
            })}
          >
            ID {sort === "id_asc" ? "↑" : sort === "id_desc" ? "↓" : ""}
          </Link>
          <Link
            href={listHref({
              nextSort: sort === "name_asc" ? "name_desc" : "name_asc",
            })}
          >
            Nimi {sort === "name_asc" ? "↑" : sort === "name_desc" ? "↓" : ""}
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
            {total} osalejat
            {showAll ? " · kuvatud kõik" : ` · leht ${page}/${pages}`}
          </span>
          <div>
            {!showAll && page > 1 ? (
              <Link
                className="secondary-button"
                href={listHref({ nextPage: page - 1 })}
              >
                Eelmine
              </Link>
            ) : null}
            {!showAll && page < pages ? (
              <Link
                className="secondary-button"
                href={listHref({ nextPage: page + 1 })}
              >
                Järgmine
              </Link>
            ) : null}
            <Link
              className="secondary-button"
              href={listHref({ all: !showAll })}
            >
              {showAll ? "Näita 50 kaupa" : "Kuva kõik"}
            </Link>
          </div>
        </nav>
      </section>
    </>
  );
}
