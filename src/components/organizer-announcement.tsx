export function OrganizerAnnouncement({
  text,
  save,
}: {
  text: string | null;
  save?: (formData: FormData) => Promise<void>;
}) {
  return (
    <section
      className="organizer-announcement"
      aria-labelledby="organizer-announcement-title"
    >
      <h2 id="organizer-announcement-title">Korraldaja teadaanded</h2>
      <p className="organizer-announcement-text">
        {text || "Teadaandeid pole."}
      </p>
      {save ? (
        <details key={text ?? ""}>
          <summary>Muuda teadaannet</summary>
          <form action={save}>
            <label htmlFor="organizer-announcement-input">
              Teadaande tekst
            </label>
            <textarea
              id="organizer-announcement-input"
              name="announcement"
              defaultValue={text ?? ""}
              rows={4}
              maxLength={2000}
            />
            <button type="submit" className="secondary-button">
              Salvesta
            </button>
          </form>
        </details>
      ) : null}
    </section>
  );
}
