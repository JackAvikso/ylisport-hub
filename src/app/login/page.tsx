import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { LoginForm } from "./login-form";
import "./login.css";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/haldus");

  return (
    <main className="login-theme">
      <div aria-hidden="true" className="login-stripe" />
      <div className="login-scene" aria-hidden="true">
        <Image
          alt=""
          className="login-photo"
          fill
          priority
          sizes="100vw"
          src="/login/avalehe-pilt.jpg"
        />
        <div className="login-scrim" />
      </div>

      <div className="login-content">
        <header className="login-header">
          <div className="login-wordmark" aria-label="Ylisport Hub">
            <span>Ylisport</span>
            <span className="login-wordmark-divider" aria-hidden="true" />
            <span>Hub</span>
          </div>
          <Image
            alt="Ylisport"
            className="login-logo"
            height={539}
            priority
            src="/login/ylisport-logo.png"
            width={639}
          />
        </header>

        <div className="login-main">
          <section className="login-intro" aria-labelledby="login-title">
            <p className="login-motto">Enne sport, siis lõbu</p>
            <h1 id="login-title">
              Ylisport <span>Hub</span>
            </h1>
            <p className="login-intro-copy">Ise tuleb parem olla.</p>
          </section>

          <section className="login-panel" aria-labelledby="login-panel-title">
            <h2 id="login-panel-title">Logi Hubi</h2>
            <LoginForm />
          </section>
        </div>

        <footer className="login-footer">
          <span>Ylisport Hub</span>
          <span>Eesti Akadeemiline Spordiliit</span>
        </footer>
      </div>
      <div aria-hidden="true" className="login-stripe" />
    </main>
  );
}
