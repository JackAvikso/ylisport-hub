import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSystemAdmin } from "@/auth/session";
import { localMailEnabled, readLocalMail } from "@/auth/mail";
export default async function LocalMailboxPage() {
  await requireSystemAdmin();
  if (!localMailEnabled()) notFound();
  const mail = await readLocalMail();
  return (
    <>
      <header className="page-header">
        <div>
          <h1>Kohalik testpostkast</h1>
          <p>Need kirjad ei ole päris e-posti aadressidele saadetud.</p>
        </div>
        <Link className="secondary-button" href="/haldus/kasutajad">
          Tagasi kasutajate juurde
        </Link>
      </header>
      {mail.length ? (
        mail.map((m) => (
          <section className="data-panel" key={m.id}>
            <h2>{m.subject}</h2>
            <p>
              {m.to} ·{" "}
              {new Date(m.createdAt).toLocaleString("et-EE", {
                timeZone: "Europe/Tallinn",
                hourCycle: "h23",
              })}
            </p>
            <p>
              Link kehtib saatmisest 30 minutit. Uus kiri tühistab varasema
              lingi.
            </p>
            <Link className="secondary-button" href={m.url}>
              Ava parooli määramine
            </Link>
          </section>
        ))
      ) : (
        <p>Kirju veel ei ole.</p>
      )}
    </>
  );
}
