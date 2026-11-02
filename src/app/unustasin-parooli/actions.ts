"use server";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { emailSchema } from "@/domain/user";
import { getDatabase } from "@/db/client";
import { users } from "@/db/schema";
import {
  allowPasswordRequest,
  issuePasswordLink,
} from "@/auth/password-recovery";
export type RecoveryState = { error?: string; success?: string };
export async function requestPasswordAction(
  _previous: RecoveryState,
  data: FormData,
): Promise<RecoveryState> {
  const parsed = emailSchema.safeParse(data.get("email"));
  if (!parsed.success) return { error: "Sisesta korrektne e-posti aadress." };
  const success =
    "Kui selle aadressiga aktiivne konto on olemas, saatsime parooli taastamise juhised.";
  const h = await headers();
  const address =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown";
  const ipAllowed = await allowPasswordRequest(`ip:${address}`, 20);
  const emailAllowed = await allowPasswordRequest(`email:${parsed.data}`, 5);
  if (!ipAllowed || !emailAllowed) return { success };
  const [user] = await getDatabase()
    .select({ id: users.id, status: users.status })
    .from(users)
    .where(eq(users.email, parsed.data));
  if (user?.status === "active") {
    try {
      await issuePasswordLink(user.id, false);
    } catch {
      /* Identical public response on mail failure. Admin can resend. */
    }
  }
  return { success };
}
