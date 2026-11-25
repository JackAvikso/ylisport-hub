"use server";

import {
  auditLogs,
  eventUsers,
  events,
  institutions,
  lodgingCatalogs,
  lodgingSchools,
  schoolCatalog,
} from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { requireSystemAdmin } from "@/auth/session";
import { defaultEventThemeColor, eventInputSchema } from "@/domain/event";
import { defaultLodgingCatalogId } from "@/lodging/constants";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { parseEstonianDateTimeLocal } from "@/domain/datetime";

export type CreateEventState = {
  error?: string;
  fields?: Record<string, string>;
  selectedSchoolIds?: string[];
};

export async function createEventAction(
  _previous: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const user = await requireSystemAdmin();
  const lodgingEnabled = formData.get("lodgingCatalogId") !== "none";
  const lodgingCatalogId = lodgingEnabled
    ? String(formData.get("lodgingCatalogId") ?? "")
    : defaultLodgingCatalogId;
  const [lodgingCatalog] = /^[0-9a-f-]{36}$/i.test(lodgingCatalogId)
    ? await getDatabase()
        .select({ id: lodgingCatalogs.id })
        .from(lodgingCatalogs)
        .where(eq(lodgingCatalogs.id, lodgingCatalogId))
        .limit(1)
    : [];
  if (!lodgingCatalog)
    return { error: "Vali olemasolev majutuse alusnimekiri." };
  const selectedSchoolIds = [
    ...new Set(formData.getAll("schoolIds").map(String)),
  ];
  const startsAtInput = String(formData.get("startsAt") ?? "");
  const endsAtInput = String(formData.get("endsAt") ?? "");
  const raw = {
    individualActivityTopEnabled:
      formData.get("individualActivityTopEnabled") === "on",
    individualPodiumTopEnabled:
      formData.get("individualPodiumTopEnabled") === "on",
    activityCoefficient: Number(formData.get("activityCoefficient") ?? 24),
    activityMinimumParticipants: Number(
      formData.get("activityMinimumParticipants") ?? 0,
    ),
    allowValuableParticipant: formData.get("allowValuableParticipant") === "on",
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
      selectedSchoolIds,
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
      selectedSchoolIds,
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
        selectedSchoolIds,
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
  const selectedSchools = selectedSchoolIds.length
    ? await db
        .select()
        .from(schoolCatalog)
        .where(inArray(schoolCatalog.id, selectedSchoolIds))
    : [];
  if (selectedSchools.length !== selectedSchoolIds.length)
    return {
      error: "Valitud kõrgkooli ei leitud alusnimekirjast.",
      selectedSchoolIds,
    };
  const eventId = await db.transaction(async (tx) => {
    const [event] = await tx
      .insert(events)
      .values({
        lodgingCatalogId,
        lodgingEnabled,
        individualActivityTopEnabled: parsed.data.individualActivityTopEnabled,
        individualPodiumTopEnabled: parsed.data.individualPodiumTopEnabled,
        activityCoefficient: parsed.data.activityCoefficient,
        activityMinimumParticipants: parsed.data.activityMinimumParticipants,
        allowValuableParticipant: parsed.data.allowValuableParticipant,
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
    if (selectedSchools.length) {
      await tx.insert(institutions).values(
        selectedSchools.map((school) => ({
          eventId: event.id,
          schoolId: school.id,
          name: school.fullName,
          shortName: school.shortName,
          normalizedName: school.normalizedName,
        })),
      );
      await tx.insert(lodgingSchools).values(
        selectedSchools.map((school) => ({
          eventId: event.id,
          schoolId: school.id,
          name: school.fullName,
          normalizedName: school.normalizedName,
        })),
      );
    }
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

  revalidatePath("/haldus", "layout");
  redirect(`/haldus/uritused/${eventId}`);
}
