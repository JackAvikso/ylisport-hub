"use client";

import { useEffect, useState } from "react";

type ScheduledSport = {
  id: string;
  name: string;
  startsAt: number;
  endsAt: number | null;
};

const timeFormatter = new Intl.DateTimeFormat("et-EE", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Tallinn",
});

function ScheduleList({
  id,
  title,
  empty,
  rows,
}: {
  id: string;
  title: string;
  empty: string;
  rows: Array<{ id: string; name: string; time: number }>;
}) {
  return (
    <section className="event-overview-chart" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {rows.length ? (
        <ol className="event-schedule-list">
          {rows.map(({ id: sportId, name, time }) => (
            <li key={sportId}>
              <time dateTime={new Date(time).toISOString()}>
                {timeFormatter.format(time)}
              </time>
              <span>{name}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p>{empty}</p>
      )}
    </section>
  );
}

export function EventScheduleSidebar({
  sports,
  initialNow,
}: {
  sports: ScheduledSport[];
  initialNow: number;
}) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    const timer = window.setInterval(updateTime, 15_000);
    document.addEventListener("visibilitychange", updateTime);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", updateTime);
    };
  }, []);

  const upcoming = sports
    .filter((sport) => sport.startsAt > now)
    .map(({ id, name, startsAt }) => ({ id, name, time: startsAt }))
    .sort((a, b) => a.time - b.time)
    .slice(0, 8);
  const completed = sports
    .flatMap(({ id, name, endsAt }) =>
      endsAt !== null && endsAt <= now ? [{ id, name, time: endsAt }] : [],
    )
    .sort((a, b) => b.time - a.time)
    .slice(0, 8);

  return (
    <aside className="event-schedule" aria-label="Alade ajakava">
      <ScheduleList
        id="event-upcoming-sports"
        title="Järgmisena algavad alad"
        empty="Ühtegi ala pole enam algamas."
        rows={upcoming}
      />
      <ScheduleList
        id="event-completed-sports"
        title="Lõppenud alad"
        empty="Ühtegi ala pole ajakava järgi veel lõppenud."
        rows={completed}
      />
    </aside>
  );
}
