import { and, eq, gt, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  publications,
  resultImportErrors,
  sportLocks,
  users,
} from "@/db/schema";
import { formatCentiseconds } from "@/domain/results-ranking";
import { formatPlace } from "@/domain/scoring";
import { getSportResultData } from "@/results/service";
import { LockHeartbeat } from "../../registreerimine/[sportId]/lock-heartbeat";
import { LiveResultRefresh } from "./live-result-refresh";
import {
  finalizeResultsAction,
  lockResultsAction,
  openResultEditorAction,
  publishResultsAction,
  takeDownAndEditAction,
} from "../actions";
import { ResultEntryList } from "./result-entry-list";
import { ResultImportPanel } from "./result-import-panel";
import { resolveImportErrorAction } from "../actions";

function formatNumber(value: string | null): string {
  if (value == null) return "";
  return new Intl.NumberFormat("et-EE", { maximumFractionDigits: 2 }).format(
    Number(value),
  );
}

export default async function ResultSportPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string; sportId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { eventId, sportId } = await params;
  const { error } = await searchParams;
  const access = await requireEventStaffAccess(eventId);
  if (access.role === "representative") notFound();
  const data = await getSportResultData(eventId, sportId);
  if (!data) notFound();
  const db = getDatabase();
  const [[publication], [lock]] = await Promise.all([
    db
      .select()
      .from(publications)
      .where(
        and(eq(publications.sportId, sportId), eq(publications.kind, "sport")),
      )
      .limit(1),
    db
      .select({
        ownerUserId: sportLocks.ownerUserId,
        sessionId: sportLocks.sessionId,
        username: users.username,
      })
      .from(sportLocks)
      .innerJoin(users, eq(users.id, sportLocks.ownerUserId))
      .where(
        and(
          eq(sportLocks.sportId, sportId),
          gt(sportLocks.expiresAt, new Date()),
        ),
      )
      .limit(1),
  ]);
  const importErrors = await db
    .select()
    .from(resultImportErrors)
    .where(
      and(
        eq(resultImportErrors.sportId, sportId),
        isNull(resultImportErrors.resolvedAt),
      ),
    )
    .orderBy(resultImportErrors.sourceRow);
  const ownLock = Boolean(
    lock &&
    lock.ownerUserId === access.user.id &&
    lock.sessionId === access.user.sessionId,
  );
  const editing = data.sport.resultLifecycle === "editing" && ownLock;
  const participantCounts = new Map<string, number>();
  for (const member of data.members)
    participantCounts.set(
      member.participantId,
      (participantCounts.get(member.participantId) ?? 0) + 1,
    );
  const teamNames = new Map<string, number>();
  for (const row of data.rows)
    if (row.entry.normalizedTeamName)
      teamNames.set(
        row.entry.normalizedTeamName,
        (teamNames.get(row.entry.normalizedTeamName) ?? 0) + 1,
      );
  const entryRows = data.rows.map((row, order) => {
    const members = data.members.filter(
      (member) => member.entryId === row.entry.id,
    );
    const mixedInstitutions =
      new Set(members.map((member) => member.institutionId).filter(Boolean))
        .size > 1;
    const errors = [
      ...(row.entry.status === "incomplete"
        ? ["Võistkonnas on alla kahe liikme."]
        : []),
      ...(row.entry.registrationWarningCodes.includes("INVALID_SEX_CATEGORY")
        ? ["Sooline kategooria on vigane."]
        : []),
    ];
    const warnings = [
      ...(mixedInstitutions ? ["Võistkonnas on eri kõrgkoolide liikmed."] : []),
    ];
    const duplicate = members.some(
      (member) => (participantCounts.get(member.participantId) ?? 0) > 1,
    );
    if (duplicate)
      warnings.push("Osaleja on samal alal mitmes registreeringus.");
    const timeRelevant =
      row.result.status !== "dsq" &&
      row.result.status !== "dns" &&
      (data.sport.resultType === "time" ||
        data.sport.resultType === "points_and_time");
    const startMissing =
      timeRelevant &&
      data.sport.timeHasSeparateStart &&
      row.result.startCentiseconds == null;
    const finishMissing = timeRelevant && row.result.finishCentiseconds == null;
    const pointsMissing =
      row.result.status !== "dsq" &&
      row.result.status !== "dns" &&
      data.sport.resultType === "points_and_time" &&
      row.result.points == null;
    const flags = [
      ...(startMissing ? ["Stardiaeg puudu"] : []),
      ...(finishMissing
        ? [data.sport.timeHasSeparateStart ? "Lõpuaeg puudu" : "Aeg puudu"]
        : []),
      ...(startMissing && finishMissing ? ["Mõlemad ajad puudu"] : []),
      ...(startMissing && !finishMissing
        ? ["Lõpuaeg olemas, stardiaeg puudu"]
        : []),
      ...(!startMissing && finishMissing && data.sport.timeHasSeparateStart
        ? ["Stardiaeg olemas, lõpuaeg puudu"]
        : []),
      ...(pointsMissing ? ["Punktid puudu"] : []),
      ...(pointsMissing && (startMissing || finishMissing)
        ? ["Mõlemad näitajad puudu"]
        : []),
      ...(row.entry.status === "incomplete" ? ["Vähem kui 2 liiget"] : []),
      ...(mixedInstitutions ? ["Eri kõrgkoolide liikmed"] : []),
      ...(row.entry.registrationWarningCodes.includes("INVALID_SEX_CATEGORY")
        ? ["Segakoosseis"]
        : []),
      ...(duplicate ? ["Korduv osaleja"] : []),
      ...(row.entry.normalizedTeamName &&
      (teamNames.get(row.entry.normalizedTeamName) ?? 0) > 1
        ? ["Korduv võistkonna nimi"]
        : []),
    ];
    return {
      entryId: row.entry.id,
      label: row.entry.teamName ?? members[0]?.fullName ?? "Nimetu kirje",
      detail: `${members.map((member) => `${member.externalId} ${member.fullName}`).join(" · ")} · ${row.representedInstitutionName ?? "Kõrgkool puudub"}`,
      members: members.map((member) => ({
        id: member.participantId,
        externalId: member.externalId ?? "—",
        name: member.fullName ?? "—",
        sex: member.sex ?? "—",
        institution: member.institutionName ?? "Kõrgkool puudub",
      })),
      isTeam: row.entry.kind === "team",
      search: `${row.entry.teamName ?? ""} ${row.representedInstitutionName ?? ""} ${members.map((member) => `${member.externalId} ${member.fullName} ${member.institutionName ?? ""}`).join(" ")}`,
      sortKey:
        row.entry.teamName ??
        members[0]?.externalId ??
        members[0]?.fullName ??
        "",
      errors,
      warnings,
      duplicate,
      institutionId: row.entry.representedInstitutionId ?? "",
      institutionName: row.representedInstitutionName ?? "Kõrgkool puudub",
      category: row.entry.category,
      order,
      flags,
      result: {
        status: row.result.status,
        points: row.result.points,
        manualPlace: row.result.manualPlace,
        startCentiseconds: row.result.startCentiseconds,
        finishCentiseconds: row.result.finishCentiseconds,
        version: row.result.version,
      },
    };
  });
  const categories =
    data.sport.sexMode === "mixed"
      ? (["mixed"] as const)
      : (["M", "N"] as const);
  return (
    <>
      {!editing ? (
        <LiveResultRefresh eventId={eventId} sportId={sportId} />
      ) : null}
      <header className="page-header">
        <div>
          <span className="eyebrow">TULEMUSED</span>
          <h1>{data.sport.name}</h1>
          <p>
            {editing
              ? "Sisestamine avatud"
              : data.sport.resultLifecycle === "final"
                ? "Lõplikud tulemused"
                : "Tulemused lukustatud"}
            {publication?.state !== "hidden"
              ? ` · avaldatud ${publication?.state === "final" ? "lõplikuna" : "esialgsena"}`
              : " · avaldamata"}
          </p>
        </div>
        <Link
          className="secondary-button"
          href={`/haldus/uritused/${eventId}/tulemused`}
        >
          Tagasi alade loendisse
        </Link>
      </header>
      {error ? <p className="form-error">{error}</p> : null}
      {data.sport.resultLifecycle === "editing" && !ownLock ? (
        <p className="form-error">
          {lock
            ? `Ala muudab ${lock.username}.`
            : "Sisestuslukk on aegunud. Ava ala uuesti tulemuste loendist."}
        </p>
      ) : null}
      {editing ? <LockHeartbeat eventId={eventId} sportId={sportId} /> : null}
      <div className="result-toolbar">
        <Link
          className="secondary-button"
          href={`/api/events/${eventId}/sports/${sportId}/xlsx`}
        >
          Ekspordi Excel
        </Link>
        {editing ? (
          <>
            <form action={lockResultsAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="secondary-button" type="submit">
                Lukusta tulemused
              </button>
            </form>
            <form action={publishResultsAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="primary-button" type="submit">
                Avalda tulemused
              </button>
            </form>
            <form action={finalizeResultsAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="primary-button" type="submit">
                Kinnita lõplikud tulemused
              </button>
            </form>
          </>
        ) : data.sport.resultLifecycle === "locked" ? (
          <>
            {publication?.state === "preliminary" ? (
              <form action={takeDownAndEditAction}>
                <input name="eventId" type="hidden" value={eventId} />
                <input name="sportId" type="hidden" value={sportId} />
                <button className="secondary-button" type="submit">
                  Võta avalikust maha ja muuda
                </button>
              </form>
            ) : (
              <>
                <form action={openResultEditorAction}>
                  <input name="eventId" type="hidden" value={eventId} />
                  <input name="sportId" type="hidden" value={sportId} />
                  <button className="secondary-button" type="submit">
                    Jätka sisestamist
                  </button>
                </form>
                <form action={publishResultsAction}>
                  <input name="eventId" type="hidden" value={eventId} />
                  <input name="sportId" type="hidden" value={sportId} />
                  <button className="primary-button" type="submit">
                    Avalda tulemused
                  </button>
                </form>
              </>
            )}
            <form action={finalizeResultsAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="primary-button" type="submit">
                Kinnita lõplikud tulemused
              </button>
            </form>
          </>
        ) : (
          <>
            <Link
              className="secondary-button"
              href={`/api/events/${eventId}/sports/${sportId}/pdf`}
            >
              Laadi PDF
            </Link>
            <form action={takeDownAndEditAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="secondary-button" type="submit">
                Taasava muutmiseks
              </button>
            </form>
            {publication?.state !== "final" ? (
              <form action={publishResultsAction}>
                <input name="eventId" type="hidden" value={eventId} />
                <input name="sportId" type="hidden" value={sportId} />
                <button className="primary-button" type="submit">
                  Avalda lõplikud tulemused
                </button>
              </form>
            ) : null}
          </>
        )}
      </div>
      <div className="results-split">
        <section className="data-panel input-pane">
          <div className="section-heading">
            <div>
              <h2>Tulemuste sisestamine</h2>
              <p>{data.rows.length} tulemust.</p>
            </div>
            {editing ? (
              <Link
                className="secondary-button"
                href={`/haldus/uritused/${eventId}/registreerimine/${sportId}?edit=1`}
              >
                Lisa või muuda osalejaid
              </Link>
            ) : null}
          </div>
          {editing ? (
            <ResultImportPanel
              eventId={eventId}
              sportId={sportId}
              form={data.sport.form}
            />
          ) : null}
          {importErrors.length > 0 ? (
            <div className="import-error-list">
              <h3>Impordi parandamist vajavad read ({importErrors.length})</h3>
              {importErrors.map((item) => (
                <article key={item.id}>
                  <div>
                    <strong>Rida {item.sourceRow}</strong>
                    <span>{item.errors.join(" ")}</span>
                    <code>{JSON.stringify(item.rawData)}</code>
                  </div>
                  {editing ? (
                    <form action={resolveImportErrorAction}>
                      <input name="eventId" type="hidden" value={eventId} />
                      <input name="sportId" type="hidden" value={sportId} />
                      <input name="errorId" type="hidden" value={item.id} />
                      <button className="secondary-button" type="submit">
                        Märgi lahendatuks
                      </button>
                    </form>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
          <ResultEntryList
            rows={entryRows}
            common={{
              eventId,
              sportId,
              resultType: data.sport.resultType,
              timeHasSeparateStart: data.sport.timeHasSeparateStart,
              editable: editing,
            }}
          />
        </section>
        <aside className="data-panel preview-pane">
          <h2>
            {data.sport.resultLifecycle === "final"
              ? "Lõplikud tulemused"
              : "Esialgsed tulemused"}
          </h2>
          {categories.map((category) => {
            const categoryRows = data.rankedByCategory[category];
            if (categoryRows.length === 0) return null;
            return (
              <section className="preview-category" key={category}>
                <h3>
                  {category === "mixed"
                    ? "Ühisarvestus"
                    : category === "M"
                      ? "Mehed"
                      : "Naised"}
                </h3>
                <div className="preview-table">
                  <div className="preview-head">
                    <span>Koht</span>
                    <span>Nimi / võistkond</span>
                    <span>Tulemus</span>
                    <span>Paremusarvestus</span>
                  </div>
                  {categoryRows.map((ranked) => {
                    const source = data.rows.find(
                      (row) => row.entry.id === ranked.entryId,
                    )!;
                    const members = data.members.filter(
                      (member) => member.entryId === ranked.entryId,
                    );
                    const resultText =
                      ranked.displayStatus === "dsq"
                        ? "DSQ"
                        : ranked.displayStatus === "dns"
                          ? "DNS"
                          : ranked.displayStatus === "missing"
                            ? "Tulemus puudub"
                            : data.sport.resultType === "manual_place"
                              ? ""
                              : data.sport.resultType === "time"
                                ? formatCentiseconds(
                                    source.result.elapsedCentiseconds,
                                  )
                                : data.sport.resultType === "points_and_time"
                                  ? `${formatNumber(source.result.points)} · ${formatCentiseconds(source.result.elapsedCentiseconds)}`
                                  : formatNumber(source.result.points);
                    return (
                      <div className="preview-result" key={ranked.entryId}>
                        <span>
                          {ranked.place ? formatPlace(ranked.place) : ""}
                        </span>
                        <span>
                          <strong>
                            {source.entry.teamName ?? members[0]?.fullName}
                          </strong>
                          {source.entry.teamName ? (
                            members.map((member) => (
                              <small key={member.participantId}>
                                {member.externalId} {member.fullName}
                              </small>
                            ))
                          ) : (
                            <small>
                              {members[0]?.externalId} ·{" "}
                              {source.representedInstitutionName}
                            </small>
                          )}
                        </span>
                        <span>{resultText}</span>
                        <span>
                          {ranked.performancePoints == null
                            ? ""
                            : `${ranked.performancePoints} p`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </aside>
      </div>
    </>
  );
}
