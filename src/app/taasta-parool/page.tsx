import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/app/login/auth-shell";
import { validPasswordToken } from "@/auth/password-recovery";
import { ResetForm } from "./reset-form";
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Vali uus parool">
      {token && validPasswordToken(token) ? (
        <ResetForm token={token} />
      ) : (
        <>
          <p className="login-error">Taastamislink puudub või on vigane.</p>
          <Link className="login-secondary" href="/unustasin-parooli">
            Telli uus taastamislink
          </Link>
        </>
      )}
    </AuthShell>
  );
}
