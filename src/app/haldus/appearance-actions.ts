"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";

export async function setAppearanceAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  const appearance = formData.get("appearance");
  if (appearance !== "light" && appearance !== "dark") return;

  await getDatabase()
    .update(users)
    .set({ appearance, updatedAt: new Date() })
    .where(eq(users.id, user.id));
  revalidatePath("/haldus", "layout");
}
