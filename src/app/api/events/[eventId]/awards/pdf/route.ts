import { notFound } from "next/navigation";
import { requireEventStaffAccess } from "@/auth/session";
import { getAwardsData } from "@/awards/service";
import { createAwardsPdf } from "@/exports/awards-export";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventStaffAccess(eventId);
  const data = await getAwardsData(eventId);
  if (!data) notFound();
  const file = await createAwardsPdf(data);
  return new Response(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="autasustamine.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
