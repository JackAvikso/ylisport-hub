import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { createReportPdf } from "@/exports/report-export";
import { getActivityReport, getPerformanceReport } from "@/reports/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; view: string }> },
) {
  const { eventId, view } = await params;
  await requireEventStaffAccess(eventId);
  const file =
    view === "performance"
      ? await getPerformanceReport(eventId).then((report) =>
          createReportPdf({
            title: "Kõrgkoolide paremusarvestus",
            columns: report.columns,
            schoolRows: report.rows,
          }),
        )
      : view === "activity-schools"
        ? await getActivityReport(eventId).then((report) =>
            createReportPdf({
              title: "Kõrgkoolide aktiivsus",
              columns: report.columns,
              schoolRows: report.schoolRows,
            }),
          )
        : view === "activity-participants"
          ? await getActivityReport(eventId).then((report) =>
              createReportPdf({
                title: "Individuaalne aktiivsus",
                columns: report.columns,
                participantRows: report.participantRows,
              }),
            )
          : notFound();
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${view}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
