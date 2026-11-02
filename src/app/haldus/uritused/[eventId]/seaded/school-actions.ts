"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  events,
  institutions,
  lodgingBookings,
  lodgingRepresentativeAssignments,
  lodgingSchools,
  participants,
  registrationLimits,
  representativeAssignments,
  schoolCatalog,
} from "@/db/schema";

export type EventSchoolState = { error?: string; success?: string };

export async function updateEventSchoolsAction(
  _previous: EventSchoolState,
  formData: FormData,
): Promise<EventSchoolState> {
  const eventId = String(formData.get("eventId") ?? "");
  const access = await requireEventAdmin(eventId);
  const desiredIds = [...new Set(formData.getAll("schoolIds").map(String))];
  const db = getDatabase();
  const [event] = await db
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status === "finished")
    return { error: "Lõpetatud ürituse kõrgkoole ei saa muuta." };
  const schools = desiredIds.length
    ? await db
        .select()
        .from(schoolCatalog)
        .where(inArray(schoolCatalog.id, desiredIds))
    : [];
  if (schools.length !== desiredIds.length)
    return { error: "Valitud kõrgkooli ei leitud alusnimekirjast." };
  const [currentInstitutions, currentLodgingSchools] = await Promise.all([
    db.select().from(institutions).where(eq(institutions.eventId, eventId)),
    db.select().from(lodgingSchools).where(eq(lodgingSchools.eventId, eventId)),
  ]);
  const desired = new Set(desiredIds);
  const removedInstitutions = currentInstitutions.filter(
    (row) => row.schoolId && !desired.has(row.schoolId),
  );
  const removedLodgingSchools = currentLodgingSchools.filter(
    (row) => row.schoolId && !desired.has(row.schoolId),
  );
  for (const row of removedInstitutions) {
    const [participant, entry, representative, limit] = await Promise.all([
      db
        .select({ id: participants.id })
        .from(participants)
        .where(eq(participants.institutionId, row.id))
        .limit(1),
      db
        .select({ id: entries.id })
        .from(entries)
        .where(eq(entries.representedInstitutionId, row.id))
        .limit(1),
      db
        .select({ userId: representativeAssignments.userId })
        .from(representativeAssignments)
        .where(eq(representativeAssignments.institutionId, row.id))
        .limit(1),
      db
        .select({ institutionId: registrationLimits.institutionId })
        .from(registrationLimits)
        .where(eq(registrationLimits.institutionId, row.id))
        .limit(1),
    ]);
    if (
      participant.length ||
      entry.length ||
      representative.length ||
      limit.length
    )
      return {
        error: `Kõrgkooli „${row.name}” ei saa eemaldada: sellega on seotud osalejad, registreeringud, limiidid või esindajad.`,
      };
  }
  for (const row of removedLodgingSchools) {
    const [booking, representative] = await Promise.all([
      db
        .select({ id: lodgingBookings.id })
        .from(lodgingBookings)
        .where(
          and(
            eq(lodgingBookings.lodgingSchoolId, row.id),
            eq(lodgingBookings.eventId, eventId),
          ),
        )
        .limit(1),
      db
        .select({ userId: lodgingRepresentativeAssignments.userId })
        .from(lodgingRepresentativeAssignments)
        .where(eq(lodgingRepresentativeAssignments.lodgingSchoolId, row.id))
        .limit(1),
    ]);
    if (booking.length || representative.length)
      return {
        error: `Kõrgkooli „${row.name}” ei saa eemaldada: sellega on seotud majutus või esindaja.`,
      };
  }
  try {
    await db.transaction(async (tx) => {
      for (const row of removedInstitutions)
        await tx.delete(institutions).where(eq(institutions.id, row.id));
      for (const row of removedLodgingSchools)
        await tx.delete(lodgingSchools).where(eq(lodgingSchools.id, row.id));
      const currentSchoolIds = new Set(
        currentInstitutions.map((row) => row.schoolId),
      );
      const currentLodgingIds = new Set(
        currentLodgingSchools.map((row) => row.schoolId),
      );
      const addedInstitutions = schools.filter(
        (school) => !currentSchoolIds.has(school.id),
      );
      const addedLodgingSchools = schools.filter(
        (school) => !currentLodgingIds.has(school.id),
      );
      if (addedInstitutions.length)
        await tx.insert(institutions).values(
          addedInstitutions.map((school) => ({
            eventId,
            schoolId: school.id,
            name: school.fullName,
            shortName: school.shortName,
            normalizedName: school.normalizedName,
          })),
        );
      if (addedLodgingSchools.length)
        await tx.insert(lodgingSchools).values(
          addedLodgingSchools.map((school) => ({
            eventId,
            schoolId: school.id,
            name: school.fullName,
            normalizedName: school.normalizedName,
          })),
        );
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: "event.schools.updated",
        entityType: "event",
        entityId: eventId,
        nextValue: { schoolIds: desiredIds },
      });
    });
  } catch {
    return {
      error:
        "Kõrgkoolide valikut ei saanud salvestada. Värskenda lehte ja proovi uuesti.",
    };
  }
  revalidatePath(`/haldus/uritused/${eventId}`, "layout");
  return { success: "Ürituse kõrgkoolid salvestatud." };
}
