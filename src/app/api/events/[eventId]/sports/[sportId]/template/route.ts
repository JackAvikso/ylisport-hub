import {
  combinedStageHeader,
  formatCombinedStageValue,
} from "@/domain/combined-stages";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { sports } from "@/db/schema";
import {
  createSportTemplate,
  timeTemplateColumns,
} from "@/domain/sport-template";
import { getSportResultData } from "@/results/service";
import {
  createNonStopTemplate,
  nonStopComponents,
  type NonStopComponent,
} from "@/domain/non-stop-workbook";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string; sportId: string }> },
) {
  const { eventId, sportId } = await params;
  await requireEventStaffAccess(eventId);
  const [sport] = await getDatabase()
    .select()
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) notFound();
  const data = await getSportResultData(eventId, sportId);
  if (!data) notFound();
  if (sport.resultType === "non_stop") {
    const component = new URL(request.url).searchParams.get(
      "component",
    ) as NonStopComponent;
    if (!(component in nonStopComponents))
      return new Response("Tundmatu alaosa.", { status: 400 });
    const file = await createNonStopTemplate(
      component,
      data.rows
        .filter((row) => row.entry.status !== "withdrawn")
        .map((row) => ({
          id:
            data.members.find((member) => member.entryId === row.entry.id)
              ?.externalId ?? "",
          start: row.result.startCentiseconds,
          finish: row.result.finishCentiseconds,
          net: row.result.elapsedCentiseconds,
          centimeters:
            component === "shot"
              ? row.result.shotPutCentimeters
              : row.result.longJumpCentimeters,
        })),
    );
    return new Response(file, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="non-stop-${component}-naidis.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }
  const existingRows = data.rows
    .filter((row) => row.entry.status !== "withdrawn")
    .map(({ entry, result }) => {
      const members = data.members.filter(
        (member) => member.entryId === entry.id,
      );
      const row: Record<string, string | number> =
        sport.form === "individual"
          ? { ID: members[0]?.externalId ?? "" }
          : { "Võistkonna nimi": entry.teamName ?? "" };
      if (sport.form === "team")
        members.forEach((member, index) => {
          row[`Liige ${index + 1} ID`] = member.externalId ?? "";
        });
      if (sport.pointsSegmentsCount)
        for (let index = 0; index < sport.pointsSegmentsCount; index += 1)
          row[`Vahetulemus ${index + 1}`] = result.pointSegments?.[index] ?? "";
      else if (
        sport.resultType === "points" ||
        sport.resultType === "points_and_time"
      )
        row.Punktid = result.points ?? "";
      if (sport.resultType === "manual_place")
        row.Koht = result.manualPlace ?? "";
      if (sport.timeHasSeparateStart) {
        Object.assign(
          row,
          timeTemplateColumns("Stardi ", result.startCentiseconds),
        );
        Object.assign(
          row,
          timeTemplateColumns("Lõpu ", result.finishCentiseconds),
        );
      } else if (
        sport.resultType === "time" ||
        sport.resultType === "points_and_time"
      )
        Object.assign(row, timeTemplateColumns("", result.finishCentiseconds));
      sport.combinedStages?.forEach((stage, index) => {
        const value = result.combinedValues?.[index] ?? null;
        row[combinedStageHeader(stage, index)] =
          stage.kind === "time"
            ? formatCombinedStageValue(value, "time")
            : (value ?? "");
      });
      row["Olek (tulemus/DSQ/DNS)"] =
        result.status === "dsq"
          ? "DSQ"
          : result.status === "dns"
            ? "DNS"
            : "tulemus";
      return row;
    });
  const file = await createSportTemplate(sport, existingRows);
  const safeName =
    sport.name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "spordiala";
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${safeName}-tulemused-naidis.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
