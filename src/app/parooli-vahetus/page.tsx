import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/auth/session";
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
      </section>
    </main>
  );
}

