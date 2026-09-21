import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/haldus");

  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">SPORDIARVESTUS</span>
        <h1>Logi töölauda</h1>
        <p>
          Administraator, sisestaja ja kõrgkooli esindaja kasutavad neile loodud
          kontot.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
