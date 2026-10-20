import Link from "next/link";

type Sport = {
  id: string;
  name: string;
  displayOrder: number;
  state: "hidden" | "preliminary" | "final";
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
            <strong>{sport.name}</strong>
            <span className={`festival-status ${sport.state}`}>
              {sport.state === "final"
                ? "Lõplikud"
                : sport.state === "preliminary"
                  ? "Esialgsed"
                  : "Tulemusi pole"}
            </span>
            {sport.state === "hidden" ? (
              <span className="festival-unavailable">Pole avatud</span>
            ) : (
              <Link
                className="festival-sport-open"
                href={`/v/${slug}/${sport.id}`}
              >
                Vaata <span aria-hidden="true">→</span>
              </Link>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
