"use server";

import { auditLogs, eventUsers, events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { requireSystemAdmin } from "@/auth/session";
import { defaultEventThemeColor, eventInputSchema } from "@/domain/event";
import { redirect } from "next/navigation";
import { parseEstonianDateTimeLocal } from "@/domain/datetime";

export type CreateEventState = {
  error?: string;
  fields?: Record<string, string>;
};

export async function createEventAction(
  _previous: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const user = await requireSystemAdmin();
  const startsAtInput = String(formData.get("startsAt") ?? "");
  const endsAtInput = String(formData.get("endsAt") ?? "");
  const raw = {
    name: String(formData.get("name") ?? ""),
    publicSlug: String(formData.get("publicSlug") ?? ""),
    description: String(formData.get("description") ?? "") || undefined,
    location: String(formData.get("location") ?? "") || undefined,
    themeColor: String(formData.get("themeColor") ?? defaultEventThemeColor),
    startsAt: parseEstonianDateTimeLocal(startsAtInput),
    endsAt: parseEstonianDateTimeLocal(endsAtInput),
  };
  const parsed = eventInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Kontrolli sisestatud andmeid.",
      fields: {
        name: raw.name,
        publicSlug: raw.publicSlug,
        description: raw.description ?? "",
        location: raw.location ?? "",
        themeColor: raw.themeColor,
        startsAt: startsAtInput,
        endsAt: endsAtInput,
      },
    };
  }

  const db = getDatabase();
  const [duplicate] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.publicSlug, parsed.data.publicSlug))
    .limit(1);
  if (duplicate)
    return {
      error: "See avaliku aadressi lõpp on juba kasutusel.",
      fields: {
        name: raw.name,
        publicSlug: raw.publicSlug,
        description: raw.description ?? "",
        location: raw.location ?? "",
        themeColor: raw.themeColor,
        startsAt: startsAtInput,
        endsAt: endsAtInput,
      },
    };
  const logo = formData.get("logo");
  let logoPath: string | null = null;
  if (logo instanceof File && logo.size > 0) {
    if (
      logo.size > 2 * 1024 * 1024 ||
      (logo.type !== "image/png" && logo.type !== "image/jpeg")
    )
      return {
        error: "Logo peab olema PNG- või JPG-fail suurusega kuni 2 MB.",
        fields: {
          name: raw.name,
          publicSlug: raw.publicSlug,
          description: raw.description ?? "",
          location: raw.location ?? "",
          themeColor: raw.themeColor,
          startsAt: startsAtInput,
          endsAt: endsAtInput,
        },
      };
    logoPath = `data:${logo.type};base64,${Buffer.from(await logo.arrayBuffer()).toString("base64")}`;
  }
  const eventId = await db.transaction(async (tx) => {
    const [event] = await tx
      .insert(events)
      .values({
        name: parsed.data.name,
        publicSlug: parsed.data.publicSlug,
        description: parsed.data.description,
        location: parsed.data.location,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        logoPath,
        themeColor: parsed.data.themeColor ?? defaultEventThemeColor,
      })
      .returning({ id: events.id });
    await tx
      .insert(eventUsers)
      .values({ eventId: event.id, userId: user.id, role: "admin" });
    await tx.insert(auditLogs).values({
      eventId: event.id,
      actorUserId: user.id,
      action: "event.created",
      entityType: "event",
      entityId: event.id,
      nextValue: { name: parsed.data.name, publicSlug: parsed.data.publicSlug },
    });
    return event.id;
  });

  redirect(`/haldus/uritused/${eventId}`);
}
