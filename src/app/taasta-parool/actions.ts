"use server";
import { consumePasswordLink } from "@/auth/password-recovery";
export type ResetState = { error?: string; success?: string };
export async function completePasswordAction(
  _previous: ResetState,
  data: FormData,
): Promise<ResetState> {
  const password = String(data.get("password") ?? "");
  if (password !== data.get("confirmation"))
    return { error: "Paroolid ei ühti." };
  if (password.length < 12 || password.length > 256)
    return { error: "Parool peab olema 12–256 märki pikk." };
  const ok = await consumePasswordLink(
    String(data.get("token") ?? ""),
    password,
  );
  return ok
    ? {
        success: "Parool on määratud. Logi sisse oma e-posti ja uue parooliga.",
      }
    : { error: "Link on aegunud või juba kasutatud. Telli uus taastamislink." };
}
