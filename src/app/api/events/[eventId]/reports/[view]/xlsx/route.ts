import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireEventStaffAccess } from "@/auth/session";
import { createReportXlsx } from "@/exports/report-export";
import { createSchoolActivityXlsx } from "@/exports/school-activity-export";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { buildSchoolActivityRanking } from "@/reports/school-activity-ranking";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; view: string }> },
) {
  const { eventId, view } = await params;
  await requireEventStaffAccess(eventId);
  const file =
    view === "performance"
      ? await getPerformanceReport(eventId).then((report) =>
          createReportXlsx({
            title: "Kõrgkoolide tulemusarvestus",
            columns: report.columns,
            schoolRows: report.rows,
          }),
        )
      : view === "activity-schools"
        ? await getActivityReport(eventId).then((report) =>
            createReportXlsx({
              title: "Kõrgkoolide aktiivsus",
              columns: report.columns,
              schoolRows: report.schoolRows,
            }),
          )
        : view === "activity-participants"
          ? await getActivityReport(eventId).then((report) =>
              createReportXlsx({
                title: "Individuaalne aktiivsus",
                columns: report.columns,
                participantRows: report.participantRows,
              }),
            )
          : view === "activity-ranking"
            ? await Promise.all([
                getActivityReport(eventId),
                getDatabase()
                  .select({
                    coefficient: events.activityCoefficient,
                    minimum: events.activityMinimumParticipants,
                  })
                  .from(events)
                  .where(eq(events.id, eventId))
                  .limit(1),
              ]).then(([report, [event]]) => {
                if (!event) notFound();
                return createSchoolActivityXlsx(
                  buildSchoolActivityRanking(
                    report.schoolRows,
                    report.participantCountBySchool,
                    event.minimum,
                    event.coefficient,
                  ),
                  event.minimum,
                  event.coefficient !== 0,
                );
              })
            : notFound();
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${view}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
