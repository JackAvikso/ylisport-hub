"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  events,
  eventUsers,
  institutions,
  lodgingRepresentativeAssignments,
  lodgingSchools,
  representativeAssignments,
  users,
} from "@/db/schema";

const allowedRoles = new Set([
  "admin",
  "entrant",
  "representative",
  "awarder",
  "director",
]);

export type AssignUserState = { error?: string; success?: string };

export async function assignEventUserAction(
  _previous: AssignUserState,
  formData: FormData,
): Promise<AssignUserState> {
  const eventId = String(formData.get("eventId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  const institutionId = String(formData.get("institutionId") ?? "");
  const access = await requireEventAdmin(eventId);

  if (!userId || !allowedRoles.has(role))
    return { error: "Vali kasutaja ja roll." };
  if (role === "representative" && !institutionId)
    return { error: "Esindajale tuleb valida kõrgkool." };

  const db = getDatabase();
  const [event] = await db
    .select({ status: events.status, lodgingEnabled: events.lodgingEnabled })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status === "finished")
    return { error: "Lõpetatud ürituse kasutajaõigusi ei saa muuta." };
  const [target] = await db
    .select({ username: users.username, status: users.status })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!target || target.status !== "active")
    return { error: "Aktiivset kasutajat ei leitud." };

  const assignmentError = await db.transaction(async (tx) => {
    let lodgingSchoolId: string | null = null;
    if (role === "representative") {
      const [institution] = await tx
        .select({
          schoolId: institutions.schoolId,
          name: institutions.name,
          normalizedName: institutions.normalizedName,
        })
        .from(institutions)
        .where(
          and(
            eq(institutions.id, institutionId),
            eq(institutions.eventId, eventId),
          ),
        )
        .limit(1);
      if (!institution) return "Kõrgkool ei kuulu sellele üritusele.";

      if (event.lodgingEnabled) {
        const match = and(
          eq(lodgingSchools.eventId, eventId),
          eq(lodgingSchools.schoolId, institution.schoolId),
        );
        let [lodgingSchool] = await tx
          .select({ id: lodgingSchools.id })
          .from(lodgingSchools)
          .where(match);
        if (!lodgingSchool) {
          await tx
            .insert(lodgingSchools)
            .values({ eventId, ...institution })
            .onConflictDoNothing();
          [lodgingSchool] = await tx
            .select({ id: lodgingSchools.id })
            .from(lodgingSchools)
            .where(match);
        }
        if (!lodgingSchool)
          return "Sama kõrgkooli majutuskirjet ei saanud luua.";
        lodgingSchoolId = lodgingSchool.id;
      }
    }

    await tx
      .insert(eventUsers)
      .values({
        eventId,
        userId,
        role: role as
          "admin" | "entrant" | "representative" | "awarder" | "director",
      })
      .onConflictDoUpdate({
        target: [eventUsers.eventId, eventUsers.userId],
        set: {
          role: role as
            "admin" | "entrant" | "representative" | "awarder" | "director",
        },
      });

    if (role === "representative") {
      if (institutionId) {
        await tx
          .insert(representativeAssignments)
          .values({ eventId, userId, institutionId })
          .onConflictDoUpdate({
            target: [
              representativeAssignments.eventId,
              representativeAssignments.userId,
            ],
            set: { institutionId },
          });
      } else {
        await tx
          .delete(representativeAssignments)
          .where(
            and(
              eq(representativeAssignments.eventId, eventId),
              eq(representativeAssignments.userId, userId),
            ),
          );
      }
      if (lodgingSchoolId) {
        await tx
          .insert(lodgingRepresentativeAssignments)
          .values({ eventId, userId, lodgingSchoolId })
          .onConflictDoUpdate({
            target: [
              lodgingRepresentativeAssignments.eventId,
              lodgingRepresentativeAssignments.userId,
            ],
            set: { lodgingSchoolId },
          });
      } else {
        await tx
          .delete(lodgingRepresentativeAssignments)
          .where(
            and(
              eq(lodgingRepresentativeAssignments.eventId, eventId),
              eq(lodgingRepresentativeAssignments.userId, userId),
            ),
          );
      }
    } else {
      await tx
        .delete(representativeAssignments)
        .where(
          and(
            eq(representativeAssignments.eventId, eventId),
            eq(representativeAssignments.userId, userId),
          ),
        );
      await tx
        .delete(lodgingRepresentativeAssignments)
        .where(
          and(
            eq(lodgingRepresentativeAssignments.eventId, eventId),
            eq(lodgingRepresentativeAssignments.userId, userId),
          ),
        );
    }

    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event_user.assigned",
      entityType: "event_user",
      entityId: userId,
      nextValue: {
        role,
        institutionId: role === "representative" ? institutionId : null,
        lodgingSchoolId:
          role === "representative" ? lodgingSchoolId || null : null,
      },
      metadata: { username: target.username },
    });
    return null;
  });
  if (assignmentError) return { error: assignmentError };

  revalidatePath(`/haldus/uritused/${eventId}/kasutajad`);
  return { success: `Kasutaja ${target.username} roll salvestati.` };
}

export async function removeEventUserAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get("eventId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const access = await requireEventAdmin(eventId);
  if (!userId || userId === access.user.id) return;

  const [event] = await getDatabase()
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status === "finished") return;

  await getDatabase().transaction(async (tx) => {
    await tx
      .delete(lodgingRepresentativeAssignments)
      .where(
        and(
          eq(lodgingRepresentativeAssignments.eventId, eventId),
          eq(lodgingRepresentativeAssignments.userId, userId),
        ),
      );
    await tx
      .delete(eventUsers)
      .where(
        and(eq(eventUsers.eventId, eventId), eq(eventUsers.userId, userId)),
      );
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "event_user.removed",
      entityType: "event_user",
      entityId: userId,
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/kasutajad`);
}
