import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/auth/session";
import { logoutAction } from "@/app/login/actions";
import { AuthShell } from "@/app/login/auth-shell";
import { PasswordForm } from "./password-form";

export default async function PasswordChangePage() {
  const user = await requireCurrentUser();
  if (!user.mustChangePassword) redirect("/haldus");
  return (
    <AuthShell title="Vali uus parool">
      <p className="login-help">
        Ajutine parool tuleb enne töölaua kasutamist välja vahetada.
      </p>
      <PasswordForm />
      <form action={logoutAction} className="login-logout">
        <button className="login-secondary" type="submit">
          Logi välja
        </button>
      </form>
    </AuthShell>
  );
}
