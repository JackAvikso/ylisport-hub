import { requireEventAccess } from "@/auth/session";

export default async function LodgingPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireEventAccess(eventId);

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">MAJUTUS</span>
          <h1>Majutus</h1>
          <p>Majutujate haldamise moodul lisatakse järgmises arendusetapis.</p>
        </div>
      </header>
      <section className="data-panel empty-state-panel">
        <span className="state state-draft">Loomisel</span>
        <h2>Majutuse funktsionaalsus on loomisel</h2>
        <p>Sellel lehel ei saa praegu andmeid sisestada ega muuta.</p>
      </section>
    </>
  );
}
