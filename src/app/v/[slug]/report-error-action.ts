"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, publications, resultErrorReports, sports } from "@/db/schema";
import { GENERAL_REPORT_VALUE } from "@/issues/report-topic";

export type ReportErrorState = {
  error?: string;
  success?: string;
  confirmationId?: string;
};

export async function reportResultErrorAction(
  _previous: ReportErrorState,
  formData: FormData,
): Promise<ReportErrorState> {
  const slug = String(formData.get("slug") ?? "").trim();
  const eventId = String(formData.get("eventId") ?? "").trim();
  const sportId = String(formData.get("sportId") ?? "").trim();
  const problem = String(formData.get("problem") ?? "").trim();
  const participantExternalId = String(
    formData.get("participantExternalId") ?? "",
  ).trim();
  // Hidden field for automated submissions; real users never fill it.
  if (String(formData.get("contactWebsite") ?? "").trim()) {
    return {
      success: "Aitäh teavitamast, tegeleme esimesel võimalusel.",
      confirmationId: crypto.randomUUID(),
    };
  }
  if ((!slug && !eventId) || !sportId || !problem || !participantExternalId) {
    return { error: "Vali teema ning täida probleem ja oma ID." };
  }
  if (problem.length > 2000 || participantExternalId.length > 80) {
    return { error: "Teade on liiga pikk." };
  }
  if (
    eventId &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      eventId,
    )
  ) {
    return { error: "Üritust ei leitud." };
  }

  const db = getDatabase();
  if (eventId) {
    const access = await requireEventAccess(eventId);
    if (access.role !== "representative") {
      return { error: "Selle ürituse esindaja õigused puuduvad." };
    }
  }
  let selectedEventId: string | undefined;
  if (sportId === GENERAL_REPORT_VALUE) {
    const [selectedEvent] = await db
      .select({ id: events.id })
      .from(events)
      .where(
        eventId
          ? eq(events.id, eventId)
          : and(eq(events.publicSlug, slug), ne(events.status, "draft")),
      )
      .limit(1);
    selectedEventId = selectedEvent?.id;
  } else {
    const [selectedSport] = eventId
      ? await db
          .select({ eventId: sports.eventId })
          .from(sports)
          .where(and(eq(sports.eventId, eventId), eq(sports.id, sportId)))
          .limit(1)
      : await db
          .select({ eventId: events.id })
          .from(events)
          .innerJoin(sports, eq(sports.eventId, events.id))
          .innerJoin(
            publications,
            and(
              eq(publications.sportId, sports.id),
              eq(publications.kind, "sport"),
              ne(publications.state, "hidden"),
            ),
          )
          .where(
            and(
              eq(events.publicSlug, slug),
              ne(events.status, "draft"),
              eq(sports.id, sportId),
            ),
          )
          .limit(1);
    selectedEventId = selectedSport?.eventId;
  }
  if (!selectedEventId)
    return {
      error:
        sportId === GENERAL_REPORT_VALUE
          ? "Üritust ei leitud."
          : "Valitud spordiala ei leitud.",
    };

  await db.insert(resultErrorReports).values({
    eventId: selectedEventId,
    sportId: sportId === GENERAL_REPORT_VALUE ? null : sportId,
    participantExternalId,
    problem,
  });
  revalidatePath(`/haldus/uritused/${selectedEventId}`, "layout");
  return {
    success: "Aitäh teavitamast, tegeleme esimesel võimalusel.",
    confirmationId: crypto.randomUUID(),
  };
}
