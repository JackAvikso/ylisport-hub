"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventStaffAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, awardReviewChecks, events, sports } from "@/db/schema";

export async function setAwardReviewCheckAction(
  eventId: string,
  itemKey: string,
  checked: boolean,
): Promise<{ error?: string }> {
  if (
    !/^[0-9a-f-]{36}$/i.test(eventId) ||
    typeof itemKey !== "string" ||
    typeof checked !== "boolean"
  )
    return { error: "Märget ei saanud salvestada." };

  const access = await requireEventStaffAccess(eventId);
  const db = getDatabase();
  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return { error: "Üritust ei leitud." };

  const isSpecial = itemKey === "activity" || itemKey === "valuable";
  if (!isSpecial) {
    if (!/^[0-9a-f-]{36}$/i.test(itemKey))
      return { error: "Spordiala ei leitud." };
    const [sport] = await db
      .select({ id: sports.id })
      .from(sports)
      .where(and(eq(sports.eventId, eventId), eq(sports.id, itemKey)))
      .limit(1);
    if (!sport) return { error: "Spordiala ei leitud." };
  }

  try {
    await db.transaction(async (tx) => {
      const where = and(
        eq(awardReviewChecks.eventId, eventId),
        eq(awardReviewChecks.itemKey, itemKey),
      );
      const [existing] = await tx
        .select({ itemKey: awardReviewChecks.itemKey })
        .from(awardReviewChecks)
        .where(where)
        .limit(1);
      if (Boolean(existing) === checked) return;

      if (checked) {
        await tx
          .insert(awardReviewChecks)
          .values({
            eventId,
            itemKey,
            sportId: isSpecial ? null : itemKey,
            checkedByUserId: access.user.id,
          })
          .onConflictDoNothing();
      } else {
        await tx.delete(awardReviewChecks).where(where);
      }
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: checked ? "award_review.checked" : "award_review.unchecked",
        entityType: "award_review",
        entityId: itemKey,
      });
    });
  } catch {
    return { error: "Märget ei saanud salvestada. Proovi uuesti." };
  }

  revalidatePath(`/haldus/uritused/${eventId}/autasustamine`);
  return {};
}
