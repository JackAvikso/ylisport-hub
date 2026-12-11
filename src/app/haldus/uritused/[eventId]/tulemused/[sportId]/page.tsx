import { EventPageEyebrow } from "@/app/haldus/uritused/[eventId]/event-breadcrumb";
import {
  combinedStageName,
  combinedStageResultText,
  formatCombinedNumber,
} from "@/domain/combined-stages";
import { LivePreliminaryToggle } from "./live-preliminary-toggle";
import { checkSportRegistration } from "@/domain/sport-registration-check";
import { FinalRoundPanel, ResultRoundTabs } from "./final-round-panel";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  publications,
  resultImportErrors,
  sportLocks,
  institutions,
  users,
} from "@/db/schema";
import {
  formatPerformancePoints,
  formatCentiseconds,
} from "@/domain/results-ranking";
import { nonStopPoints } from "@/domain/non-stop";
import { formatPlace } from "@/domain/scoring";
import { getSportResultData } from "@/results/service";
import { LockHeartbeat } from "./lock-heartbeat";
import { LiveResultRefresh } from "./live-result-refresh";
import { ClearResultsForm } from "./clear-results-form";
import {
  finalizeResultsAction,
  lockResultsAction,
  openResultEditorAction,
  setLivePreliminaryAction,
  takeDownAndEditAction,
} from "../actions";
import { ResultEntryList } from "./result-entry-list";
import { ResultImportPanel } from "./result-import-panel";
import { NonStopImportPanel } from "./non-stop-import-panel";
import { NonStopEntryList } from "./non-stop-entry-list";
import { ManualParticipantForm } from "./manual-participant-form";
import { resolveImportErrorAction } from "../actions";

function formatNumber(value: string | null): string {
  if (value == null) return "";
  return new Intl.NumberFormat("et-EE", { maximumFractionDigits: 4 }).format(
    Number(value),
  );
}

type ImportError = typeof resultImportErrors.$inferSelect;

function groupImportErrors(items: ImportError[]) {
  const groups = new Map<string, { label: string; items: ImportError[] }>();
  for (const item of items) {
    const id = item.rawData.id ?? item.rawData.ID;
    const key = id == null || String(id).trim() === "" ? item.id : `id:${id}`;
    const existing = groups.get(key);
    if (existing) existing.items.push(item);
    else
      groups.set(key, {
        label: id == null ? `Rida ${item.sourceRow}` : `ID ${id}`,
        items: [item],
      });
  }
  return [...groups.values()];
}

const componentLabels: Record<string, string> = {
  run: "Jooks",
  shot: "Kuulitõuge",
  jump: "Kaugushüpe",
};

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
  const institutionRows = !data.sport.openToRepresentatives
    ? await db
        .select({
          id: institutions.id,
          name: institutions.name,
          shortName: institutions.shortName,
        })
        .from(institutions)
        .where(eq(institutions.eventId, eventId))
        .orderBy(asc(institutions.shortName))
    : [];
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
        acquiredAt: sportLocks.acquiredAt,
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
  const importErrorGroups = groupImportErrors(importErrors);
  const entryOpen = data.sport.resultLifecycle === "editing" && Boolean(lock);
  const ownLock = Boolean(
    lock &&
    lock.ownerUserId === access.user.id &&
    lock.sessionId === access.user.sessionId,
  );
  const editing =
    access.role !== "director" &&
    data.sport.resultLifecycle === "editing" &&
    ownLock;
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
      ...checkSportRegistration(
        data.sport,
        members,
        row.entry.representedInstitutionId,
      ).problems,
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
      warnings.push(
        "Topeltosalus: osaleja on samal spordialal mitmes registreeringus. Mõlemad tulemused võib sisestada.",
      );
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
    const timeFlag = data.sport.timeHasSeparateStart
      ? startMissing && !finishMissing
        ? "Stardiaeg puudu"
        : !startMissing && finishMissing
          ? "Lõpuaeg puudu"
          : startMissing && finishMissing && row.result.status === "valid"
            ? "Aeg puudu"
            : null
      : finishMissing && row.result.status === "valid"
        ? "Aeg puudu"
        : null;
    const flags = [
      ...(timeFlag ? [timeFlag] : []),
      ...(pointsMissing && row.result.status === "valid"
        ? ["Punktid puudu"]
        : []),
      ...(row.entry.status === "incomplete" ? ["Vähem kui 2 liiget"] : []),
      ...(mixedInstitutions ? ["Eri kõrgkoolide liikmed"] : []),
      ...(row.entry.registrationWarningCodes.includes("INVALID_SEX_CATEGORY")
        ? ["Segakoosseis"]
        : []),
      ...(duplicate ? ["Topeltosalus"] : []),
      ...(row.entry.normalizedTeamName &&
      (teamNames.get(row.entry.normalizedTeamName) ?? 0) > 1
        ? ["Korduv võistkonna nimi"]
        : []),
    ];
    return {
      entryId: row.entry.id,
      label: row.entry.teamName ?? members[0]?.fullName ?? "Nimetu kirje",
      detail: `${members.map((member) => `${member.externalId} ${member.fullName}`).join(" · ")} · ${row.representedInstitutionShortName ?? row.representedInstitutionName ?? "Kõrgkool puudub"}`,
      members: members.map((member) => ({
        id: member.participantId,
        institutionId: member.institutionId ?? "",
        externalId: member.externalId ?? "—",
        name: member.fullName ?? "—",
        sex: member.sex ?? "—",
        institution:
          member.institutionShortName ??
          member.institutionName ??
          "Kõrgkool puudub",
      })),
      isTeam: row.entry.kind === "team",
      search: `${row.entry.teamName ?? ""} ${row.representedInstitutionName ?? ""} ${row.representedInstitutionShortName ?? ""} ${members.map((member) => `${member.externalId} ${member.fullName} ${member.institutionName ?? ""} ${member.institutionShortName ?? ""}`).join(" ")}`,
      sortKey:
        row.entry.teamName ??
        members[0]?.externalId ??
        members[0]?.fullName ??
        "",
      errors,
      warnings,
      duplicate,
      institutionId: row.entry.representedInstitutionId ?? "",
      institutionName:
        row.representedInstitutionShortName ??
        row.representedInstitutionName ??
        "Kõrgkool puudub",
      category: row.entry.category,
      order,
      flags,
      result: {
        status: row.result.status,
        points: row.result.points,
        pointSegments: row.result.pointSegments,
        isRector: row.result.isRector,
        combinedValues: row.result.combinedValues,
        manualPlace: row.result.manualPlace,
        startCentiseconds: row.result.startCentiseconds,
        finishCentiseconds: row.result.finishCentiseconds,
        elapsedCentiseconds: row.result.elapsedCentiseconds,
        shotPutCentimeters: row.result.shotPutCentimeters,
        longJumpCentimeters: row.result.longJumpCentimeters,
        version: row.result.version,
      },
    };
  });
  const categories =
    data.sport.sexMode === "mixed"
      ? (["mixed"] as const)
      : (["M", "N"] as const);
  return (
    <div className="staff-workflow-page staff-results-page">
      {!editing ? (
        <LiveResultRefresh eventId={eventId} sportId={sportId} />
      ) : null}
      <header className="page-header">
        <div>
          <EventPageEyebrow
            current={data.sport.name}
            parent={{ path: "tulemused", label: "Tulemuste sisestamine" }}
          >
            TULEMUSED
          </EventPageEyebrow>
          <div className="sport-result-title-row">
            <h1>{data.sport.name}</h1>
            <div
              className="sport-result-statuses"
              role="group"
              aria-label="Tulemuste olek"
            >
              <span
                className="sport-result-status"
                data-tone={entryOpen ? "editing" : "neutral"}
              >
                {entryOpen
                  ? `Sisestamiseks avatud${lock?.username ? ` (${lock.username})` : ""}`
                  : "Sisestamine suletud"}
              </span>
              <span
                className="sport-result-status"
                data-tone={
                  publication?.state === "final"
                    ? "final"
                    : publication?.state === "preliminary" ||
                        data.sport.showLivePreliminary === true
                      ? "preliminary"
                      : "neutral"
                }
              >
                {publication?.state === "final"
                  ? "Avaldatud lõplikuna"
                  : publication?.state === "preliminary"
                    ? "Tulemused avaldatud esialgsena"
                    : data.sport.showLivePreliminary === true
                      ? "Esialgsed tulemused veebis"
                      : "Avaldamata"}
              </span>
            </div>
          </div>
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
            : "Sisestuslukk on aegunud. Jätkamiseks vali „Jätka sisestamist“."}
        </p>
      ) : null}
      {editing && lock ? (
        <LockHeartbeat
          eventId={eventId}
          sportId={sportId}
          acquiredAt={lock.acquiredAt.toISOString()}
        />
      ) : null}
      <div className="result-toolbar">
        <Link
          className="secondary-button"
          href={`/api/events/${eventId}/sports/${sportId}/xlsx`}
        >
          Ekspordi Excel
        </Link>
        {access.role === "director" ? (
          <Link
            className="secondary-button"
            href={`/api/events/${eventId}/sports/${sportId}/pdf`}
          >
            Laadi PDF
          </Link>
        ) : editing ? (
          <>
            <form action={lockResultsAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="secondary-button" type="submit">
                Peata sisestamine
              </button>
            </form>

            <ClearResultsForm
              eventId={eventId}
              sportId={sportId}
              sportName={data.sport.name}
              canDeleteSport={access.role === "admin"}
            />
          </>
        ) : data.sport.resultLifecycle === "empty" ||
          data.sport.resultLifecycle === "editing" ? (
          !lock || ownLock ? (
            <form action={openResultEditorAction}>
              <input name="eventId" type="hidden" value={eventId} />
              <input name="sportId" type="hidden" value={sportId} />
              <button className="primary-button" type="submit">
                {data.sport.resultLifecycle === "empty"
                  ? "Alusta sisestamist"
                  : "Jätka sisestamist"}
              </button>
            </form>
          ) : null
        ) : data.sport.resultLifecycle === "locked" ? (
          <>
            {publication?.state === "preliminary" &&
            data.sport.showLivePreliminary !== true ? (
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
                    {data.sport.showLivePreliminary === true
                      ? "Muuda"
                      : "Jätka sisestamist"}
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
          </>
        )}
        {access.role !== "director" &&
        data.sport.resultLifecycle !== "final" ? (
          <LivePreliminaryToggle
            initialValue={
              data.sport.showLivePreliminary ??
              publication?.state === "preliminary"
            }
            save={setLivePreliminaryAction.bind(null, eventId, sportId)}
          />
        ) : null}
      </div>
      <div
        className={`results-split${data.sport.resultType === "non_stop" ? " non-stop-results-split" : ""}`}
      >
        <section className="data-panel input-pane">
          <div className="section-heading">
            <div>
              <h2>Tulemuste sisestamine</h2>
              <p>{data.rows.length} tulemust.</p>
            </div>
          </div>
          {editing ? (
            <div className="registration-editor-section">
              <ManualParticipantForm
                eventId={eventId}
                sportId={sportId}
                form={data.sport.form}
                resultType={data.sport.resultType}
                distanceUnit={data.sport.distanceUnit}
                pointsSegmentsCount={data.sport.pointsSegmentsCount}
                timeHasSeparateStart={data.sport.timeHasSeparateStart}
                teamMinSize={data.sport.teamMinSize}
                teamMinWomen={data.sport.teamMinWomen}
                allowMixedInstitutions={data.sport.allowMixedInstitutions}
                teamMaxSize={data.sport.teamMaxSize}
                institutions={institutionRows.map((school) => ({
                  id: school.id,
                  name: school.shortName ?? school.name,
                }))}
              />
            </div>
          ) : null}
          {editing && data.sport.resultType === "non_stop" ? (
            <NonStopImportPanel eventId={eventId} sportId={sportId} />
          ) : editing ? (
            <ResultImportPanel
              eventId={eventId}
              sportId={sportId}
              form={data.sport.form}
            />
          ) : null}
          {importErrors.length > 0 ? (
            <div className="import-error-list">
              <details className="import-error-overview">
                <summary>
                  Impordi parandamist vajavad read: {importErrors.length} viga,{" "}
                  {importErrorGroups.length} gruppi
                </summary>
                <div className="import-error-groups">
                  {importErrorGroups.map((group) => {
                    const descriptions = [
                      ...new Set(
                        group.items.map((item) => item.errors.join(" ")),
                      ),
                    ];
                    const components = [
                      ...new Set(
                        group.items
                          .map((item) => String(item.rawData.component ?? ""))
                          .filter(Boolean),
                      ),
                    ];
                    return (
                      <details
                        className="import-error-group"
                        key={group.items[0].id}
                      >
                        <summary>
                          <strong>{group.label}</strong>
                          <span>{group.items.length} viga</span>
                          {components.length > 0 ? (
                            <span>
                              {components
                                .map(
                                  (component) =>
                                    componentLabels[component] ?? component,
                                )
                                .join(", ")}
                            </span>
                          ) : null}
                          {descriptions.length === 1 ? (
                            <span>{descriptions[0]}</span>
                          ) : null}
                        </summary>
                        <div className="import-error-items">
                          {group.items.map((item) => (
                            <article key={item.id}>
                              <div>
                                <strong>
                                  Rida {item.sourceRow}
                                  {item.rawData.component
                                    ? ` · ${componentLabels[String(item.rawData.component)] ?? item.rawData.component}`
                                    : ""}
                                </strong>
                                <span>{item.errors.join(" ")}</span>
                                <code>{JSON.stringify(item.rawData)}</code>
                              </div>
                              {editing ? (
                                <form action={resolveImportErrorAction}>
                                  <input
                                    name="eventId"
                                    type="hidden"
                                    value={eventId}
                                  />
                                  <input
                                    name="sportId"
                                    type="hidden"
                                    value={sportId}
                                  />
                                  <input
                                    name="errorId"
                                    type="hidden"
                                    value={item.id}
                                  />
                                  <button
                                    className="secondary-button"
                                    type="submit"
                                  >
                                    Märgi lahendatuks
                                  </button>
                                </form>
                              ) : null}
                            </article>
                          ))}
                        </div>
                      </details>
                    );
                  })}
                </div>
              </details>
            </div>
          ) : null}
          <ResultRoundTabs
            key={data.sport.updatedAt.toISOString()}
            enabled={data.sport.hasFinalRound}
            final={
              <FinalRoundPanel
                eventId={eventId}
                sportId={sportId}
                resultType={data.sport.resultType}
                editable={editing}
                rows={data.rows.map((row) => ({
                  entryId: row.entry.id,
                  label:
                    row.entry.teamName ??
                    data.members
                      .filter((member) => member.entryId === row.entry.id)
                      .map(
                        (member) => member.externalId + " · " + member.fullName,
                      )
                      .join(", "),
                  version: row.result.version,
                  qualified: row.result.finalQualified,
                  result: row.result.finalResult,
                }))}
              />
            }
          >
            {data.sport.resultType === "non_stop" ? (
              <NonStopEntryList
                rows={entryRows}
                eventId={eventId}
                sportId={sportId}
                editable={editing}
              />
            ) : (
              <ResultEntryList
                rows={entryRows}
                registration={{
                  teamMinSize: data.sport.teamMinSize,
                  teamMaxSize: data.sport.teamMaxSize,
                  teamMinWomen: data.sport.teamMinWomen,
                  allowMixedInstitutions: data.sport.allowMixedInstitutions,
                  institutions: institutionRows.map((s) => ({
                    id: s.id,
                    name: s.shortName ?? s.name,
                  })),
                }}
                common={{
                  eventId,
                  sportId,
                  resultType: data.sport.resultType,
                  distanceUnit: data.sport.distanceUnit,
                  pointsSegmentsCount: data.sport.pointsSegmentsCount,
                  allowRectorDoublePoints:
                    data.sport.form === "individual" &&
                    data.sport.allowRectorDoublePoints,
                  combinedStages: data.sport.combinedStages,
                  timeHasSeparateStart: data.sport.timeHasSeparateStart,
                  editable: editing,
                  openToRepresentatives: data.sport.openToRepresentatives,
                }}
              />
            )}
          </ResultRoundTabs>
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
                    ? "Segaarvestus"
                    : category === "M"
                      ? "Mehed"
                      : "Naised"}
                </h3>
                <div
                  className={`preview-table${data.sport.resultType === "non_stop" ? " preview-table-non-stop" : ""}`}
                >
                  <div className="preview-head">
                    <span>Koht</span>
                    <span>Nimi / võistkond</span>
                    {data.sport.resultType === "non_stop" ? (
                      <>
                        <span>Jooks</span>
                        <span>Kuulitõuge</span>
                        <span>Kaugushüpe</span>
                        <span>Kokku</span>
                      </>
                    ) : (
                      <span>Tulemus</span>
                    )}
                    <span>Tulemusarvestus</span>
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
                                  : formatNumber(source.result.points) +
                                    (source.result.points != null &&
                                    data.sport.distanceUnit
                                      ? ` ${data.sport.distanceUnit}`
                                      : "");
                    const nonStop =
                      data.sport.resultType === "non_stop"
                        ? nonStopPoints(source.result)
                        : null;
                    const showPoints = ranked.displayStatus === "ranked";
                    return (
                      <div className="preview-result" key={ranked.entryId}>
                        <span>
                          {ranked.place ? formatPlace(ranked.place) : ""}
                        </span>
                        <span>
                          <strong
                            title={
                              source.entry.teamName ??
                              members[0]?.fullName ??
                              undefined
                            }
                          >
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
                              {source.representedInstitutionShortName ??
                                source.representedInstitutionName}
                            </small>
                          )}
                        </span>
                        {nonStop ? (
                          <>
                            <span className="non-stop-preview-value">
                              <strong>
                                {formatCentiseconds(
                                  nonStop.elapsedCentiseconds,
                                ) || "—"}
                              </strong>
                              {showPoints ? (
                                <small>{nonStop.run} p</small>
                              ) : null}
                            </span>
                            <span className="non-stop-preview-value">
                              <strong>
                                {source.result.shotPutCentimeters == null
                                  ? "—"
                                  : `${formatNumber(String(source.result.shotPutCentimeters / 100))} m`}
                              </strong>
                              {showPoints ? (
                                <small>{nonStop.shot} p</small>
                              ) : null}
                            </span>
                            <span className="non-stop-preview-value">
                              <strong>
                                {source.result.longJumpCentimeters == null
                                  ? "—"
                                  : `${formatNumber(String(source.result.longJumpCentimeters / 100))} m`}
                              </strong>
                              {showPoints ? (
                                <small>{nonStop.jump} p</small>
                              ) : null}
                            </span>
                            <span>
                              {showPoints ? `${nonStop.total} p` : resultText}
                            </span>
                          </>
                        ) : (
                          <span>
                            {ranked.combinedScore ? (
                              <>
                                <strong>
                                  {formatCombinedNumber(
                                    ranked.combinedScore.totalTwice / 2,
                                  )}{" "}
                                  p
                                </strong>
                                {data.sport.combinedStages?.map(
                                  (stage, index) => (
                                    <small key={index}>
                                      {combinedStageName(stage, index)}:{" "}
                                      {combinedStageResultText(
                                        stage,
                                        ranked.combinedScore?.stages[index],
                                      )}
                                    </small>
                                  ),
                                )}
                              </>
                            ) : (
                              resultText
                            )}
                          </span>
                        )}
                        <span>
                          {ranked.performancePoints == null
                            ? ""
                            : formatPerformancePoints(ranked)}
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
    </div>
  );
}
