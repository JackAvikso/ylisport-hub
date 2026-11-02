"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireSystemAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { institutions, lodgingSchools, schoolCatalog } from "@/db/schema";

export type SchoolFormState = { error?: string; success?: string };

function normalizeName(value: string) {
  return value.trim().toLocaleLowerCase("et-EE").replace(/\s+/g, " ");
}

export async function saveSchoolAction(
  _previous: SchoolFormState,
  formData: FormData,
): Promise<SchoolFormState> {
  await requireSystemAdmin();
  const id = String(formData.get("id") ?? "");
  const fullName = String(formData.get("fullName") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const shortName = String(formData.get("shortName") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!fullName || !shortName || fullName.length > 240 || shortName.length > 80)
    return {
      error: "Sisesta kõrgkooli täisnimi ja kuni 80 märgi pikkune lühinimi.",
    };
  const normalizedName = normalizeName(fullName);
  const db = getDatabase();
  const [duplicate] = await db
    .select({ id: schoolCatalog.id })
    .from(schoolCatalog)
    .where(eq(schoolCatalog.normalizedName, normalizedName))
    .limit(1);
  if (duplicate && duplicate.id !== id)
    return { error: "Selle nimega kõrgkool on alusnimekirjas juba olemas." };
  const existingShortNames = await db
    .select({ id: schoolCatalog.id, shortName: schoolCatalog.shortName })
    .from(schoolCatalog);
  if (
    existingShortNames.some(
      (school) =>
        school.id !== id &&
        normalizeName(school.shortName) === normalizeName(shortName),
    )
  )
    return { error: "See lühinimi on juba teisel kõrgkoolil kasutusel." };
  if (id) {
    const [existing] = await db
      .select({ id: schoolCatalog.id })
      .from(schoolCatalog)
      .where(eq(schoolCatalog.id, id))
      .limit(1);
    if (!existing) return { error: "Kõrgkooli ei leitud." };
  }
  let logoPath: string | null | undefined =
    formData.get("removeLogo") === "on" ? null : undefined;
  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (logo.size > 2 * 1024 * 1024)
      return { error: "Logo võib olla kuni 2 MB." };
    const bytes = Buffer.from(await logo.arrayBuffer());
    const png = bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const webp =
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP";
    const mime = png
      ? "image/png"
      : jpeg
        ? "image/jpeg"
        : webp
          ? "image/webp"
          : null;
    if (!mime) return { error: "Logo peab olema PNG-, JPG- või WebP-pilt." };
    logoPath = "data:" + mime + ";base64," + bytes.toString("base64");
  }
  try {
    await db.transaction(async (tx) => {
      if (id) {
        await tx
          .update(schoolCatalog)
          .set({
            fullName,
            shortName,
            normalizedName,
            logoPath,
            updatedAt: new Date(),
          })
          .where(eq(schoolCatalog.id, id));
        await tx
          .update(institutions)
          .set({
            name: fullName,
            shortName,
            normalizedName,
            updatedAt: new Date(),
          })
          .where(eq(institutions.schoolId, id));
        await tx
          .update(lodgingSchools)
          .set({ name: fullName, normalizedName, updatedAt: new Date() })
          .where(eq(lodgingSchools.schoolId, id));
      } else {
        await tx
          .insert(schoolCatalog)
          .values({ fullName, shortName, normalizedName, logoPath });
      }
    });
  } catch {
    return {
      error:
        "Kõrgkooli ei saanud salvestada. Kontrolli, ega nimi ole juba kasutusel.",
    };
  }
  revalidatePath("/haldus", "layout");
  revalidatePath("/haldus/korgkoolid");
  revalidatePath("/haldus/uritused/uus");
  revalidatePath("/v", "layout");
  return { success: "Kõrgkool salvestatud." };
}
