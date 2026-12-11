import {
  combinedStageName,
  combinedStageResultText,
  formatCombinedNumber,
} from "@/domain/combined-stages";
import { SchoolName } from "@/components/school-name";
import {
  formatPerformancePoints,
  formatCentiseconds,
  finalRoundComplete,
  hasCompleteResult,
} from "@/domain/results-ranking";
import { formatPlace } from "@/domain/scoring";
import type { SportResultData } from "@/results/service";
import { nonStopPoints } from "@/domain/non-stop";
import type { ReactNode } from "react";

function numberText(value: string | null): string {
  return value == null
    ? ""
    : new Intl.NumberFormat("et-EE", { maximumFractionDigits: 4 }).format(
        Number(value),
      );
}

export function resultText(
  data: NonNullable<SportResultData>,
  entryId: string,
  displayStatus: "ranked" | "missing" | "dsq" | "dns",
  preliminary = false,
): string {
  const row = data.rows.find((item) => item.entry.id === entryId)!;
  if (
    !preliminary &&
    data.sport.hasFinalRound &&
    row.result.finalQualified &&
    row.result.finalResult?.status === "valid" &&
    finalRoundComplete(data.rankedByCategory[row.entry.category], data.sport)
  )
    return finalRoundText(data, entryId);
  if (displayStatus === "dsq") return "DSQ";
  if (displayStatus === "dns") return "DNS";
  if (displayStatus === "missing") {
    if (row.entry.status === "incomplete") return "Võistkond pooleli";
    if (
      data.sport.pointsSegmentsCount &&
      row.result.pointSegments?.some((value) => value != null) &&
      row.result.pointSegments.some((value) => value == null)
    )
      return `${numberText(row.result.points)} (pooleli)`;
    if (
      data.sport.resultType === "points_and_time" &&
      row.result.points == null &&
      row.result.elapsedCentiseconds == null
    )
      return "Punktid ja aeg puudu";
    if (
      data.sport.timeHasSeparateStart &&
      row.result.startCentiseconds == null &&
      row.result.finishCentiseconds == null
    )
      return "Stardi- ja lõpuaeg puudu";
    if (
      data.sport.timeHasSeparateStart &&
      row.result.startCentiseconds == null &&
      row.result.finishCentiseconds != null
    )
      return "Stardiaeg puudu";
    if (
      row.result.finishCentiseconds == null &&
      (data.sport.resultType === "time" ||
        data.sport.resultType === "points_and_time")
    )
      return "Lõpuaeg puudu";
    if (
      data.sport.resultType === "points_and_time" &&
      row.result.points == null
    )
      return "Punktid puudu";
    return "Tulemus puudub";
  }
  if (data.sport.resultType === "combined_stages") {
    const score = data.rankedByCategory[row.entry.category].find(
      (item) => item.entryId === entryId,
    )?.combinedScore;
    return score ? formatCombinedNumber(score.totalTwice / 2) + " p" : "";
  }
  if (data.sport.resultType === "manual_place") return "";
  if (data.sport.resultType === "time")
    return formatCentiseconds(row.result.elapsedCentiseconds);
  if (data.sport.resultType === "points_and_time")
    return `${numberText(row.result.points)} · ${formatCentiseconds(row.result.elapsedCentiseconds)}`;
  const result = numberText(row.result.points);
  return row.result.points != null && data.sport.distanceUnit
    ? `${result} ${data.sport.distanceUnit}`
    : result;
}

export function finalRoundText(
  data: NonNullable<SportResultData>,
  entryId: string,
): string {
  const row = data.rows.find((item) => item.entry.id === entryId)!;
  if (!row.result.finalQualified) return "—";
  const final = row.result.finalResult;
  if (!final) return "Ootab finaalitulemust";
  if (final.status === "dns") return "Ei osalenud finaalis";
  if (
    !hasCompleteResult(
      { entryId, institutionId: row.entry.representedInstitutionId, ...final },
      data.sport,
    )
  )
    return "Finaalitulemus pooleli";
  if (data.sport.resultType === "time")
    return formatCentiseconds(final.elapsedCentiseconds);
  if (data.sport.resultType === "manual_place")
    return String(final.manualPlace ?? "");
  const points = numberText(final.points == null ? null : String(final.points));
  if (data.sport.resultType === "points_and_time")
    return points + " · " + formatCentiseconds(final.elapsedCentiseconds);
  return final.points != null && data.sport.distanceUnit
    ? `${points} ${data.sport.distanceUnit}`
    : points;
}
export function finalRoundLabel(
  data: NonNullable<SportResultData>,
  entryId: string,
): string {
  const row = data.rows.find((item) => item.entry.id === entryId)!;
  if (!data.sport.hasFinalRound || !row.result.finalQualified) return "";
  return row.result.finalResult?.status === "dns"
    ? "Ei osalenud finaalis"
    : !row.result.finalResult ||
        !hasCompleteResult(
          {
            entryId,
            institutionId: row.entry.representedInstitutionId,
            ...row.result.finalResult,
          },
          data.sport,
        )
      ? "Finaali"
      : "";
}

export function PublicResultTable({
  data,
  compact = false,
  rowIds,
  rowIdPrefix = "participant",
  selectedCategory,
  status,
}: {
  data: NonNullable<SportResultData>;
  compact?: boolean;
  rowIds?: string[];
  rowIdPrefix?: string;
  selectedCategory?: "M" | "N";
  status?: ReactNode;
}) {
  const visibleRows = rowIds ? new Set(rowIds) : null;
  const categories =
    data.sport.sexMode === "mixed"
      ? (["mixed"] as const)
      : selectedCategory
        ? [selectedCategory]
        : (["M", "N"] as const);
  return (
    <div
      className={
        compact ? "public-result-groups compact" : "public-result-groups"
      }
    >
      {categories.map((category) => {
        const rows = data.rankedByCategory[category].filter(
          (ranked) =>
            !visibleRows ||
            data.members.some(
              (member) =>
                member.entryId === ranked.entryId &&
                visibleRows.has(
                  `participant-${member.participantId}-${ranked.entryId}`,
                ),
            ),
        );
        if (rows.length === 0 && !status)
          return selectedCategory ? (
            <p className="empty-row" key={category}>
              Selles arvestuses tulemusi ei ole.
            </p>
          ) : null;
        const heading = (
          <h2>
            {category === "mixed"
              ? "Segaarvestus"
              : category === "M"
                ? "Mehed"
                : "Naised"}
          </h2>
        );
        return (
          <section className="public-result-category" key={category}>
            {status ? (
              <div className="public-result-category-heading">
                {heading}
                {status}
              </div>
            ) : !selectedCategory ? (
              heading
            ) : null}
            {rows.length === 0 ? (
              <p className="empty-row">Selles arvestuses tulemusi ei ole.</p>
            ) : (
              <div className="public-table-scroll">
                <table className="public-results-table sport-results-table">
                  <thead>
                    <tr>
                      <th>Koht</th>
                      <th>ID</th>
                      <th>Nimi</th>
                      {data.sport.sexMode === "mixed" ? <th>Sugu</th> : null}
                      <th>Kõrgkool</th>
                      {data.sport.form === "team" ? <th>Võistkond</th> : null}
                      {data.sport.combinedStages?.map((stage, index) => (
                        <th key={"combined-" + index}>
                          {combinedStageName(stage, index)}
                        </th>
                      ))}
                      {data.sport.pointsSegmentsCount
                        ? Array.from(
                            { length: data.sport.pointsSegmentsCount },
                            (_, index) => (
                              <th key={index}>Vahetulemus {index + 1}</th>
                            ),
                          )
                        : null}
                      {data.sport.hasFinalRound ? (
                        <>
                          <th>Eelvooru tulemus</th>
                          <th>Finaali tulemus</th>
                        </>
                      ) : data.sport.resultType === "non_stop" ? (
                        <>
                          <th>Jooks</th>
                          <th>Jooksu p</th>
                          <th>Kuulitõuge</th>
                          <th>Kuulitõuke p</th>
                          <th>Kaugushüpe</th>
                          <th>Kaugushüppe p</th>
                          <th>Kokku</th>
                        </>
                      ) : data.sport.resultType === "points_and_time" ? (
                        <>
                          <th>Punktid</th>
                          <th>Aeg</th>
                        </>
                      ) : data.sport.resultType !== "manual_place" ? (
                        <th>
                          {data.sport.resultType === "combined_stages"
                            ? "Kohapunkte kokku"
                            : "Tulemus"}
                        </th>
                      ) : null}
                      {data.sport.includeInPerformance ? (
                        <th>Tulemusarvestus</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.flatMap((ranked) => {
                      const source = data.rows.find(
                        (row) => row.entry.id === ranked.entryId,
                      )!;
                      const members = data.members.filter(
                        (member) =>
                          member.entryId === ranked.entryId &&
                          (data.sport.form === "team" ||
                            !visibleRows ||
                            visibleRows.has(
                              `participant-${member.participantId}-${ranked.entryId}`,
                            )),
                      );
                      const isTeam = data.sport.form === "team";
                      const rowSpan = isTeam ? members.length : undefined;
                      return members.map((member, memberIndex) => {
                        const sharedCell = (
                          content: ReactNode,
                          key?: number,
                        ) =>
                          memberIndex === 0 ? (
                            <td
                              key={key}
                              rowSpan={rowSpan}
                              className={
                                isTeam ? "team-result-shared" : undefined
                              }
                            >
                              {content}
                            </td>
                          ) : null;
                        return (
                          <tr
                            id={`${rowIdPrefix}-${member.participantId}-${ranked.entryId}`}
                            className={[
                              ranked.displayStatus === "missing"
                                ? "missing-result"
                                : "",
                              isTeam && memberIndex === 0
                                ? "team-result-start"
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            key={`${ranked.entryId}_${member.participantId}`}
                          >
                            {sharedCell(
                              ranked.place ? formatPlace(ranked.place) : "",
                            )}
                            <td>{member.externalId}</td>
                            <td>
                              {member.fullName}
                              {!isTeam &&
                                finalRoundLabel(data, ranked.entryId) && (
                                  <span className="final-round-label">
                                    {finalRoundLabel(data, ranked.entryId)}
                                  </span>
                                )}
                            </td>
                            {data.sport.sexMode === "mixed" ? (
                              <td>{member.sex}</td>
                            ) : null}
                            {data.sport.form === "team" ? (
                              sharedCell(
                                <SchoolName
                                  name={source.representedInstitutionName}
                                  logoOnly
                                  fullNameFallback
                                />,
                              )
                            ) : (
                              <td>
                                <SchoolName
                                  name={member.institutionName}
                                  logoOnly
                                  fullNameFallback
                                />
                              </td>
                            )}
                            {data.sport.form === "team"
                              ? sharedCell(
                                  <strong>
                                    {source.entry.teamName}
                                    {finalRoundLabel(data, ranked.entryId) && (
                                      <span className="final-round-label">
                                        {finalRoundLabel(data, ranked.entryId)}
                                      </span>
                                    )}
                                  </strong>,
                                )
                              : null}
                            {data.sport.combinedStages?.map((stage, index) =>
                              sharedCell(
                                combinedStageResultText(
                                  stage,
                                  ranked.combinedScore?.stages[index],
                                ),
                                index,
                              ),
                            )}
                            {data.sport.pointsSegmentsCount
                              ? Array.from(
                                  { length: data.sport.pointsSegmentsCount },
                                  (_, index) =>
                                    sharedCell(
                                      source.result.pointSegments?.[index] ==
                                        null
                                        ? ""
                                        : numberText(
                                            source.result.pointSegments[index],
                                          ),
                                      index,
                                    ),
                                )
                              : null}
                            {data.sport.hasFinalRound ? (
                              <>
                                {sharedCell(
                                  data.sport.resultType === "manual_place"
                                    ? source.result.manualPlace
                                    : resultText(
                                        data,
                                        ranked.entryId,
                                        ranked.displayStatus,
                                        true,
                                      ),
                                )}
                                {sharedCell(
                                  finalRoundText(data, ranked.entryId),
                                )}
                              </>
                            ) : data.sport.resultType === "non_stop" ? (
                              (() => {
                                const score = nonStopPoints(source.result);
                                return (
                                  <>
                                    {sharedCell(
                                      formatCentiseconds(
                                        score.elapsedCentiseconds,
                                      ),
                                    )}
                                    {sharedCell(
                                      ranked.displayStatus === "ranked"
                                        ? score.run
                                        : "",
                                    )}
                                    {sharedCell(
                                      source.result.shotPutCentimeters == null
                                        ? ""
                                        : numberText(
                                            String(
                                              source.result.shotPutCentimeters /
                                                100,
                                            ),
                                          ),
                                    )}
                                    {sharedCell(
                                      ranked.displayStatus === "ranked"
                                        ? score.shot
                                        : "",
                                    )}
                                    {sharedCell(
                                      source.result.longJumpCentimeters == null
                                        ? ""
                                        : numberText(
                                            String(
                                              source.result
                                                .longJumpCentimeters / 100,
                                            ),
                                          ),
                                    )}
                                    {sharedCell(
                                      ranked.displayStatus === "ranked"
                                        ? score.jump
                                        : "",
                                    )}
                                    {sharedCell(
                                      ranked.displayStatus === "ranked"
                                        ? score.total
                                        : resultText(
                                            data,
                                            ranked.entryId,
                                            ranked.displayStatus,
                                          ),
                                    )}
                                  </>
                                );
                              })()
                            ) : data.sport.resultType === "points_and_time" ? (
                              <>
                                {sharedCell(
                                  ranked.displayStatus === "ranked"
                                    ? numberText(source.result.points)
                                    : resultText(
                                        data,
                                        ranked.entryId,
                                        ranked.displayStatus,
                                      ),
                                )}
                                {sharedCell(
                                  ranked.displayStatus === "ranked"
                                    ? formatCentiseconds(
                                        source.result.elapsedCentiseconds,
                                      )
                                    : "",
                                )}
                              </>
                            ) : data.sport.resultType !== "manual_place" ? (
                              sharedCell(
                                resultText(
                                  data,
                                  ranked.entryId,
                                  ranked.displayStatus,
                                ),
                              )
                            ) : null}
                            {data.sport.includeInPerformance
                              ? sharedCell(
                                  ranked.performancePoints != null
                                    ? formatPerformancePoints(ranked)
                                    : "",
                                )
                              : null}
                          </tr>
                        );
                      });
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
