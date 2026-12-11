import { lockResultsAction } from "../../actions";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string; sportId: string }> },
) {
  if (request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 415 });
  }
  const input: unknown = await request.json().catch(() => null);
  if (
    !input ||
    typeof input !== "object" ||
    !("acquiredAt" in input) ||
    typeof input.acquiredAt !== "string" ||
    !Number.isFinite(Date.parse(input.acquiredAt))
  ) {
    return new Response(null, { status: 400 });
  }
  const { eventId, sportId } = await params;
  const form = new FormData();
  form.set("eventId", eventId);
  form.set("sportId", sportId);
  form.set("acquiredAt", input.acquiredAt);
  await lockResultsAction(form);
  return new Response(null, { status: 204 });
}
