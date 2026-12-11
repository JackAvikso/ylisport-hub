"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventAdmin } from "@/auth/session";
import { parseBillingAmount } from "@/billing/money";
import type { BillingSportForm } from "@/billing/overview";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  billingPayments,
  events,
  institutions,
  lodgingSchools,
  sports,
} from "@/db/schema";

type BillingFormState = { error?: string; success?: string };

export async function saveBillingPrices(
  eventId: string,
  sportForm: BillingSportForm,
  _state: BillingFormState,
  formData: FormData,
): Promise<BillingFormState> {
  const access = await requireEventAdmin(eventId);
  if (sportForm !== "individual" && sportForm !== "team")
    return { error: "Tundmatu alade liik." };
  const useCommonPrice = formData.get("useCommonPrice") === "on";
  const commonPrice = useCommonPrice
    ? parseBillingAmount(formData.get("commonPrice"))
    : null;
  if (useCommonPrice && commonPrice == null)
    return { error: "Sisesta kehtiv ühine hind eurodes." };
  const db = getDatabase();
  const result = await db.transaction(async (tx) => {
    const [event] = await tx
      .select({ id: events.id })
      .from(events)
      .where(eq(events.id, eventId))
      .for("update");
    if (!event) return { error: "Üritust ei leitud." };
    const sportPrices: Array<{ id: string; price: number | null }> = [];
    if (!useCommonPrice) {
      const currentSports = await tx
        .select({ id: sports.id, name: sports.name })
        .from(sports)
        .where(and(eq(sports.eventId, eventId), eq(sports.form, sportForm)));
      for (const sport of currentSports) {
        const input = formData.get(`price-${sport.id}`);
        if (input === null) continue;
        const price = parseBillingAmount(input);
        if (price === undefined)
          return { error: `Kontrolli ala „${sport.name}“ hinda.` };
        sportPrices.push({ id: sport.id, price });
      }
    }
    await tx
      .update(events)
      .set(
        sportForm === "individual"
          ? { individualBillingPriceCents: commonPrice ?? null }
          : { teamBillingPriceCents: commonPrice ?? null },
      )
      .where(eq(events.id, eventId));
    for (const { id, price } of sportPrices) {
      await tx
        .update(sports)
        .set({ billingPriceCents: price })
        .where(
          and(
            eq(sports.id, id),
            eq(sports.eventId, eventId),
            eq(sports.form, sportForm),
          ),
        );
    }
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "billing.prices_updated",
      entityType: "event",
      entityId: eventId,
      nextValue: { sportForm, commonPrice, sportPrices },
    });
    return { success: "Hinnad salvestatud." };
  });
  if (result.success) revalidatePath(`/haldus/uritused/${eventId}/arveldamine`);
  return result;
}

export async function saveBillingPayment(
  eventId: string,
  schoolId: string,
  _state: BillingFormState,
  formData: FormData,
): Promise<BillingFormState> {
  const access = await requireEventAdmin(eventId);
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(schoolId)) {
    return { error: "Kõrgkooli ei leitud." };
  }
  const receivedCents = parseBillingAmount(formData.get("received"));
  if (receivedCents == null) return { error: "Sisesta kehtiv laekunud summa." };
  const db = getDatabase();
  const result = await db.transaction(async (tx) => {
    const [event] = await tx
      .select({ lodgingEnabled: events.lodgingEnabled })
      .from(events)
      .where(eq(events.id, eventId))
      .for("update");
    if (!event) return { error: "Üritust ei leitud." };
    const [[institution], [lodgingSchool], [previousPayment]] =
      await Promise.all([
        tx
          .select({ id: institutions.id })
          .from(institutions)
          .where(
            and(
              eq(institutions.eventId, eventId),
              eq(institutions.schoolId, schoolId),
            ),
          )
          .limit(1),
        event.lodgingEnabled
          ? tx
              .select({ id: lodgingSchools.id })
              .from(lodgingSchools)
              .where(
                and(
                  eq(lodgingSchools.eventId, eventId),
                  eq(lodgingSchools.schoolId, schoolId),
                ),
              )
              .limit(1)
          : Promise.resolve([]),
        tx
          .select({ receivedCents: billingPayments.receivedCents })
          .from(billingPayments)
          .where(
            and(
              eq(billingPayments.eventId, eventId),
              eq(billingPayments.schoolId, schoolId),
            ),
          )
          .limit(1),
      ]);
    if (!institution && !lodgingSchool && !previousPayment)
      return { error: "Kõrgkool ei kuulu selle ürituse arveldusse." };
    await tx
      .insert(billingPayments)
      .values({ eventId, schoolId, receivedCents })
      .onConflictDoUpdate({
        target: [billingPayments.eventId, billingPayments.schoolId],
        set: { receivedCents, updatedAt: new Date() },
      });
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: "billing.payment_updated",
      entityType: "school",
      entityId: schoolId,
      previousValue: { receivedCents: previousPayment?.receivedCents ?? 0 },
      nextValue: { receivedCents },
    });
    return { success: "Laekunud summa salvestatud." };
  });
  if (result.success) revalidatePath(`/haldus/uritused/${eventId}/arveldamine`);
  return result;
}
