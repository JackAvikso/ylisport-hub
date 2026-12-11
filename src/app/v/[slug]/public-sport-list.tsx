import Link from "next/link";

type Sport = {
  id: string;
  name: string;
  tournamentUrl?: string | null;
  displayOrder: number;
  state: "hidden" | "editing" | "preliminary" | "final";
};

export function PublicSportList({
  slug,
  sports,
}: {
  slug: string;
  sports: Sport[];
}) {
  return (
    <>
      <div className="festival-sport-heading">
        <h2>Spordialad</h2>
      </div>
      <div className="festival-sport-list">
        {sports.length === 0 ? (
          <p className="festival-empty">Spordialasid veel ei ole.</p>
        ) : null}
        {sports.map((sport) => (
          <article key={sport.id}>
            <span
              className={`festival-sport-number ${sport.state === "hidden" ? "is-hidden" : ""}`}
            >
              {String(sport.displayOrder).padStart(2, "0")}
            </span>
            <strong className="festival-sport-name">{sport.name}</strong>
            <span className={`festival-status ${sport.state}`}>
              {sport.state === "final"
                ? "Lõplikud"
                : sport.state === "preliminary"
                  ? "Esialgsed tulemused"
                  : sport.state === "editing"
                    ? "Sisestamisel"
                    : "Pole avatud"}
            </span>
            {sport.tournamentUrl || sport.state !== "hidden" ? (
              <div className="festival-sport-actions">
                {sport.tournamentUrl ? (
                  <a
                    className="secondary-button"
                    href={sport.tournamentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Turniiritabel
                  </a>
                ) : null}
                {sport.state !== "hidden" ? (
                  <Link
                    className="festival-sport-open"
                    href={`/v/${slug}/${sport.id}`}
                  >
                    Vaata
                  </Link>
                ) : null}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
