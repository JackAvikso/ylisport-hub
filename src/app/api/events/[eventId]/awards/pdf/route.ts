import { notFound } from "next/navigation";
import { requireEventAwardView } from "@/auth/session";
import { getAwardsData } from "@/awards/service";
import { getAwardSummaryData } from "@/awards/summary-service";
import { createAwardsPdf } from "@/exports/awards-export";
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
  const file = await createAwardsPdf(
    selection.data,
    selection.options,
    summaries,
  );
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${new URL(request.url).searchParams.has("preview") ? "inline" : "attachment"}; filename="autasustamine.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
