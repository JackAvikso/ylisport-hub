import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { LoginForm } from "./login-form";
import { AuthShell } from "./auth-shell";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/haldus");
  return (
    <AuthShell title="Logi Hubi">
      <LoginForm />
    </AuthShell>
  );
}
