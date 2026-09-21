const modules = [
  ["Üritused", "Loo üritus ning halda selle üldandmeid ja olekut."],
  ["Osalejad", "Impordi osalejad Excelist ja paranda alusandmeid."],
  ["Spordialad", "Valmista alad, ajakava ja arvestusreeglid ette."],
  ["Tulemused", "Sisesta tulemused ning jälgi esialgset järjestust."],
  ["Aruanded", "Vaata paremus- ja aktiivsusarvestust ning ekspordi tulemused."],
] as const;

export default function HomePage() {
  return (
    <main className="shell">
      <header className="hero">
        <div>
          <span className="eyebrow">SPORDIARVESTUS</span>
          <h1>Võistluse juhtimine ühes kohas</h1>
          <p>Osalejad, registreeringud, tulemused ja koondarvestused kontrollitavas töövoos.</p>
        </div>
        <div className="status" role="status">
          <span className="status-dot" aria-hidden="true" />
          Projektialus töötab
        </div>
      </header>

      <section aria-labelledby="modules-heading">
        <div className="section-heading">
          <div>
            <span className="eyebrow">HALDUS</span>
            <h2 id="modules-heading">Rakenduse moodulid</h2>
          </div>
          <span className="badge">Kontrollpunkt 0</span>
        </div>
        <div className="module-grid">
          {modules.map(([name, description], index) => (
            <article className="module-card" key={name}>
              <span className="module-number">{String(index + 1).padStart(2, "0")}</span>
              <h3>{name}</h3>
              <p>{description}</p>
              <span className="coming-soon">Ettevalmistamisel</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

