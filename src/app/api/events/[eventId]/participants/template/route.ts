import { requireEventRegistrationView } from "@/auth/session";
import { createParticipantTemplate } from "@/domain/participant-import";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;
  await requireEventRegistrationView(eventId);
  const file = await createParticipantTemplate();
  return new Response(file, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="osalejate-naidis.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
