import { formatCentiseconds } from "@/domain/results-ranking";
import { formatPlace } from "@/domain/scoring";
import type { SportResultData } from "@/results/service";
import { nonStopPoints } from "@/domain/non-stop";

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
): string {
  const row = data.rows.find((item) => item.entry.id === entryId)!;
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
  if (data.sport.resultType === "manual_place") return "";
  if (data.sport.resultType === "time")
    return formatCentiseconds(row.result.elapsedCentiseconds);
  if (data.sport.resultType === "points_and_time")
    return `${numberText(row.result.points)} · ${formatCentiseconds(row.result.elapsedCentiseconds)}`;
  return numberText(row.result.points);
}

export function PublicResultTable({
  data,
  compact = false,
  rowIds,
  rowIdPrefix = "participant",
}: {
  data: NonNullable<SportResultData>;
  compact?: boolean;
  rowIds?: string[];
  rowIdPrefix?: string;
}) {
  const visibleRows = rowIds ? new Set(rowIds) : null;
  const categories =
    data.sport.sexMode === "mixed"
      ? (["mixed"] as const)
      : (["M", "N"] as const);
  const showRepresentedInstitution =
    data.sport.form === "team" &&
    data.rows.some((row) =>
      data.members.some(
        (member) =>
          member.entryId === row.entry.id &&
          member.institutionId !== row.entry.representedInstitutionId,
      ),
    );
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
        if (rows.length === 0) return null;
        return (
          <section className="public-result-category" key={category}>
            <h2>
              {category === "mixed"
                ? "Segaarvestus"
                : category === "M"
                  ? "Mehed"
                  : "Naised"}
            </h2>
            <div className="public-table-scroll">
              <table className="public-results-table">
                <thead>
                  <tr>
                    <th>Koht</th>
                    <th>ID</th>
                    <th>Nimi</th>
                    {data.sport.sexMode === "mixed" ? <th>Sugu</th> : null}
                    <th>Kõrgkool</th>
                    {showRepresentedInstitution ? (
                      <th>Esindatav kõrgkool</th>
                    ) : null}
                    {data.sport.form === "team" ? <th>Võistkond</th> : null}
                    {data.sport.pointsSegmentsCount
                      ? Array.from(
                          { length: data.sport.pointsSegmentsCount },
                          (_, index) => (
                            <th key={index}>Vahetulemus {index + 1}</th>
                          ),
                        )
                      : null}
                    {data.sport.resultType === "non_stop" ? (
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
                      <th>Tulemus</th>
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
                        (!visibleRows ||
                          visibleRows.has(
                            `participant-${member.participantId}-${ranked.entryId}`,
                          )),
                    );
                    return members.map((member, memberIndex) => (
                      <tr
                        id={`${rowIdPrefix}-${member.participantId}-${ranked.entryId}`}
                        className={
                          ranked.displayStatus === "missing"
                            ? "missing-result"
                            : ""
                        }
                        key={`${ranked.entryId}_${member.participantId}`}
                      >
                        <td>{ranked.place ? formatPlace(ranked.place) : ""}</td>
                        <td>{member.externalId}</td>
                        <td>{member.fullName}</td>
                        {data.sport.sexMode === "mixed" ? (
                          <td>{member.sex}</td>
                        ) : null}
                        <td>{member.institutionName}</td>
                        {showRepresentedInstitution ? (
                          <td>{source.representedInstitutionName}</td>
                        ) : null}
                        {data.sport.form === "team" ? (
                          <td>{source.entry.teamName}</td>
                        ) : null}
                        {data.sport.pointsSegmentsCount
                          ? Array.from(
                              { length: data.sport.pointsSegmentsCount },
                              (_, index) => (
                                <td key={index}>
                                  {source.result.pointSegments?.[index] == null
                                    ? ""
                                    : numberText(
                                        source.result.pointSegments[index],
                                      )}
                                </td>
                              ),
                            )
                          : null}
                        {data.sport.resultType === "non_stop" ? (
                          (() => {
                            const score = nonStopPoints(source.result);
                            return (
                              <>
                                <td>
                                  {formatCentiseconds(
                                    score.elapsedCentiseconds,
                                  )}
                                </td>
                                <td>
                                  {ranked.displayStatus === "ranked"
                                    ? score.run
                                    : ""}
                                </td>
                                <td>
                                  {source.result.shotPutCentimeters == null
                                    ? ""
                                    : numberText(
                                        String(
                                          source.result.shotPutCentimeters /
                                            100,
                                        ),
                                      )}
                                </td>
                                <td>
                                  {ranked.displayStatus === "ranked"
                                    ? score.shot
                                    : ""}
                                </td>
                                <td>
                                  {source.result.longJumpCentimeters == null
                                    ? ""
                                    : numberText(
                                        String(
                                          source.result.longJumpCentimeters /
                                            100,
                                        ),
                                      )}
                                </td>
                                <td>
                                  {ranked.displayStatus === "ranked"
                                    ? score.jump
                                    : ""}
                                </td>
                                <td>
                                  {ranked.displayStatus === "ranked"
                                    ? score.total
                                    : resultText(
                                        data,
                                        ranked.entryId,
                                        ranked.displayStatus,
                                      )}
                                </td>
                              </>
                            );
                          })()
                        ) : data.sport.resultType === "points_and_time" ? (
                          <>
                            <td>
                              {ranked.displayStatus === "ranked"
                                ? numberText(source.result.points)
                                : memberIndex === 0
                                  ? resultText(
                                      data,
                                      ranked.entryId,
                                      ranked.displayStatus,
                                    )
                                  : ""}
                            </td>
                            <td>
                              {ranked.displayStatus === "ranked"
                                ? formatCentiseconds(
                                    source.result.elapsedCentiseconds,
                                  )
                                : ""}
                            </td>
                          </>
                        ) : data.sport.resultType !== "manual_place" ? (
                          <td>
                            {resultText(
                              data,
                              ranked.entryId,
                              ranked.displayStatus,
                            )}
                          </td>
                        ) : null}
                        {data.sport.includeInPerformance ? (
                          <td>
                            {memberIndex === 0 &&
                            ranked.performancePoints != null
                              ? `${ranked.performancePoints} p`
                              : ""}
                          </td>
                        ) : null}
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
