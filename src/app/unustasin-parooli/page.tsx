import { AuthShell } from "@/app/login/auth-shell";
import { RecoveryForm } from "./recovery-form";
export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Unustasid parooli?">
      <p className="login-help">
        Sisesta oma konto e-post. Saadame sulle lingi uue parooli määramiseks.
      </p>
      <RecoveryForm />
    </AuthShell>
  );
}
