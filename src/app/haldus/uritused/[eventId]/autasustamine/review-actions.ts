"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAwardEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { auditLogs, awardReviewChecks, events, sports } from "@/db/schema";
import type { AwardStatus } from "./award-status";

export async function setAwardStatusAction(
  eventId: string,
  itemKey: string,
  status: AwardStatus,
): Promise<{ error?: string }> {
  if (
    !/^[0-9a-f-]{36}$/i.test(eventId) ||
    typeof itemKey !== "string" ||
    !["working", "ready", "awarded"].includes(status)
  )
    return { error: "Märget ei saanud salvestada." };

  const access = await requireEventAwardEditor(eventId);
  const db = getDatabase();
  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) return { error: "Üritust ei leitud." };

  const isSpecial = [
    "activity",
    "valuable",
    "performance",
    "activity-ranking",
  ].includes(itemKey);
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
        .select({ awardedAt: awardReviewChecks.awardedAt })
        .from(awardReviewChecks)
        .where(where)
        .limit(1);
      const previous: AwardStatus = !existing
        ? "working"
        : existing.awardedAt
          ? "awarded"
          : "ready";
      if (previous === status) return;

      if (status === "working") {
        await tx.delete(awardReviewChecks).where(where);
      } else if (existing) {
        await tx
          .update(awardReviewChecks)
          .set({
            checkedByUserId: access.user.id,
            checkedAt: new Date(),
            awardedAt: status === "awarded" ? new Date() : null,
          })
          .where(where);
      } else {
        await tx
          .insert(awardReviewChecks)
          .values({
            eventId,
            itemKey,
            sportId: isSpecial ? null : itemKey,
            checkedByUserId: access.user.id,
            awardedAt: status === "awarded" ? new Date() : null,
          })
          .onConflictDoUpdate({
            target: [awardReviewChecks.eventId, awardReviewChecks.itemKey],
            set: {
              checkedByUserId: access.user.id,
              checkedAt: new Date(),
              awardedAt: status === "awarded" ? new Date() : null,
            },
          });
      }
      await tx.insert(auditLogs).values({
        eventId,
        actorUserId: access.user.id,
        action: `award_review.${status}`,
        entityType: "award_review",
        entityId: itemKey,
        previousValue: { status: previous },
        nextValue: { status },
      });
    });
  } catch {
    return { error: "Märget ei saanud salvestada. Proovi uuesti." };
  }

  revalidatePath(`/haldus/uritused/${eventId}/autasustamine`);
  return {};
}
