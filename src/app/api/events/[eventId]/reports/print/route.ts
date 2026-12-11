import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, sports } from "@/db/schema";
import { normalizePublicSlug } from "@/domain/event";
import { createReportPdf, createReportWorkbook } from "@/exports/report-export";
import {
  createResultsPrint,
  printContentTypes,
  type PrintSection,
} from "@/exports/results-print";
import {
  createSchoolActivityPdf,
  createSchoolActivityWorkbook,
} from "@/exports/school-activity-export";
import { createSportPdf, createSportWorkbook } from "@/exports/sport-export";
import { printReports, type PrintFormat } from "@/reports/print-options";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { getSportResultData } from "@/results/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventStaffAccess(eventId);
  const form = await request.formData().catch(() => null);
  const format = form?.get("format");
  const scope = form?.get("scope");
  if (
    (format !== "xlsx" && format !== "pdf" && format !== "docx") ||
    (scope !== "all" && scope !== "selected")
  ) {
    return new Response("Vali failivorming ja tulemused.", { status: 400 });
  }

  const db = getDatabase();
  const [[event], eventSports] = await Promise.all([
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select({ id: sports.id, label: sports.name })
      .from(sports)
      .where(eq(sports.eventId, eventId))
      .orderBy(asc(sports.displayOrder), asc(sports.name)),
  ]);
  if (!event) notFound();
  const available = [...printReports, ...eventSports];
  const requested = new Set(form?.getAll("items"));
  const selected =
    scope === "all"
      ? available
      : available.filter(({ id }) => requested.has(id));
  if (
    !selected.length ||
    (scope === "selected" && selected.length !== requested.size)
  ) {
    return new Response("Vali selle ürituse alad või arvestused.", {
      status: 400,
    });
  }

  async function* sections(): AsyncGenerator<PrintSection> {
    let activity: Awaited<ReturnType<typeof getActivityReport>> | undefined;
    for (const { id, label } of selected) {
      if (id === "performance") {
        const report = await getPerformanceReport(eventId);
        const data = {
          title: label,
          columns: report.columns,
          schoolRows: report.rows,
        };
        yield {
          label,
          workbook: () => createReportWorkbook(data),
          pdf: () => createReportPdf(data),
        };
      } else if (
        id === "activity-ranking" ||
        id === "activity-schools" ||
        id === "activity-participants"
      ) {
        activity ??= await getActivityReport(eventId);
        if (id === "activity-ranking") {
          const minimum = event!.activityMinimumParticipants;
          const ranking = buildSchoolActivityRanking(
            activity.schoolRows,
            activity.participantCountBySchool,
            minimum,
            event!.activityCoefficient,
          );
          yield {
            label,
            workbook: () =>
              createSchoolActivityWorkbook(
                ranking,
                minimum,
                event!.activityCoefficient !== 0,
              ),
            pdf: () =>
              createSchoolActivityPdf(
                ranking,
                minimum,
                event!.activityCoefficient !== 0,
              ),
          };
        } else {
          const data = {
            title: label,
            columns: activity.columns,
            ...(id === "activity-schools"
              ? { schoolRows: activity.schoolRows }
              : { participantRows: activity.participantRows }),
          };
          yield {
            label,
            workbook: () => createReportWorkbook(data),
            pdf: () => createReportPdf(data),
          };
        }
      } else {
        const data = await getSportResultData(eventId, id);
        if (!data) notFound();
        yield {
          label,
          workbook: () => createSportWorkbook(data, event!),
          pdf: () => createSportPdf(data, event!, "Spordiala tulemused"),
        };
      }
    }
  }

  const file = await createResultsPrint(format, sections());
  const slug = normalizePublicSlug(event.name) || "uritus";
  return new Response(file, {
    headers: {
      "Content-Type": printContentTypes[format satisfies PrintFormat],
      "Content-Disposition": `attachment; filename="${slug}-tulemused.${format}"`,
      "Cache-Control": "no-store",
    },
  });
}
