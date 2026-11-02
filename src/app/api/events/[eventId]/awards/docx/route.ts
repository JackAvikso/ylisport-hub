import { notFound } from "next/navigation";
import { requireEventAwardView } from "@/auth/session";
import { getAwardsData } from "@/awards/service";
import { getAwardSummaryData } from "@/awards/summary-service";
import { createAwardsDocx } from "@/exports/awards-export";
import { selectAwardsForExport } from "@/exports/awards-selection";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventAwardView(eventId);
  const data = await getAwardsData(eventId);
  if (!data) notFound();
  const selection = selectAwardsForExport(request, data);
  if (!selection) return new Response("Vigane alade valik", { status: 400 });
  const summaries =
    selection.options.includePerformance ||
    selection.options.includeActivityRanking
      ? await getAwardSummaryData(eventId)
      : undefined;
  const file = await createAwardsDocx(
    selection.data,
    selection.options,
    summaries,
  );
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": 'attachment; filename="autasustamine.docx"',
      "Cache-Control": "no-store",
    },
  });
}
