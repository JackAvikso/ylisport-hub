import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getAwardsData } from "@/awards/service";
import { createAwardsXlsx } from "@/exports/awards-export";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventStaffAccess(eventId);
  const data = await getAwardsData(eventId);
  if (!data) notFound();
  const file = await createAwardsXlsx(data);
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="autasustamine.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
