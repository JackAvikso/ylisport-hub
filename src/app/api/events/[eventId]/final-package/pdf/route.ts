import { asc, eq } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";
import { notFound } from "next/navigation";
import { requireEventAdminView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, sports } from "@/db/schema";
import { createReportPdf } from "@/exports/report-export";
import { createSportPdf } from "@/exports/sport-export";
import { getActivityReport, getPerformanceReport } from "@/reports/service";
import { getSportResultData } from "@/results/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventAdminView(eventId);
  const db = getDatabase();
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status !== "finished") notFound();
  const sportRows = await db
    .select()
    .from(sports)
    .where(eq(sports.eventId, eventId))
    .orderBy(asc(sports.displayOrder));
  const merged = await PDFDocument.create();
  for (const sport of sportRows) {
    const data = await getSportResultData(eventId, sport.id);
    if (!data) continue;
    const source = await PDFDocument.load(
      await createSportPdf(data, event, "Loplikud tulemused"),
    );
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  const performance = await getPerformanceReport(eventId);
  const performancePdf = await PDFDocument.load(
    await createReportPdf({
      title: "Kõrgkoolide tulemusarvestus",
      columns: performance.columns,
      schoolRows: performance.rows,
    }),
  );
  (
    await merged.copyPages(performancePdf, performancePdf.getPageIndices())
  ).forEach((page) => merged.addPage(page));
  const activity = await getActivityReport(eventId);
  const activityPdf = await PDFDocument.load(
    await createReportPdf({
      title: "Kõrgkoolide aktiivsus",
      columns: activity.columns,
      schoolRows: activity.schoolRows,
    }),
  );
  (await merged.copyPages(activityPdf, activityPdf.getPageIndices())).forEach(
    (page) => merged.addPage(page),
  );
  const participantActivityPdf = await PDFDocument.load(
    await createReportPdf({
      title: "Individuaalne aktiivsus",
      columns: activity.columns,
      participantRows: activity.participantRows,
    }),
  );
  (
    await merged.copyPages(
      participantActivityPdf,
      participantActivityPdf.getPageIndices(),
    )
  ).forEach((page) => merged.addPage(page));
  const bytes = await merged.save();
  const file = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="loplik-tulemuste-pakett.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
