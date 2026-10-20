import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/auth/session";
import { logoutAction } from "@/app/login/actions";
import { PasswordForm } from "./password-form";

export default async function PasswordChangePage() {
  const user = await requireCurrentUser();
  if (!user.mustChangePassword) redirect("/haldus");
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">ESIMENE SISSELOGIMINE</span>
        <h1>Vali uus parool</h1>
        <p>Ajutine parool tuleb enne töölaua kasutamist välja vahetada.</p>
        <PasswordForm />
        <form action={logoutAction} style={{ marginTop: 16 }}>
          <button className="secondary-button" type="submit">
            Logi välja
          </button>
        </form>
      </section>
    </main>
  );
}
