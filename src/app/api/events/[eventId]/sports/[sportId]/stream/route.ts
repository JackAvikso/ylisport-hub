import { and, eq } from "drizzle-orm";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { sports } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string; sportId: string }> },
) {
  const { eventId, sportId } = await params;
  await requireEventStaffAccess(eventId);
  const [sport] = await getDatabase()
    .select({ id: sports.id })
    .from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.eventId, eventId)))
    .limit(1);
  if (!sport) return new Response("Spordiala ei leitud.", { status: 404 });
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode("retry: 5000\nevent: refresh\ndata: connected\n\n"),
      );
      timer = setInterval(
        () =>
          controller.enqueue(
            encoder.encode(`event: refresh\ndata: ${Date.now()}\n\n`),
          ),
        4000,
      );
      request.signal.addEventListener(
        "abort",
        () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {}
        },
        { once: true },
      );
    },
    cancel() {
      if (timer) clearInterval(timer);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
