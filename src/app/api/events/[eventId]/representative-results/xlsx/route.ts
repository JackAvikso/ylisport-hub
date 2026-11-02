import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { createRepresentativeResultsXlsx } from "@/exports/representative-results-export";
import { getRepresentativeResults } from "@/representatives/results";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role !== "representative") notFound();
  const data = await getRepresentativeResults(eventId, access.user.id);
  if (!data) notFound();
  const file = await createRepresentativeResultsXlsx(data);
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="tulemused.xlsx"; filename*=UTF-8''${encodeURIComponent(data.institutionName.replace(/[\\/:*?"<>|\r\n]/g, " ").trim() + " tulemused.xlsx")}`,
      "Cache-Control": "no-store",
    },
  });
}
