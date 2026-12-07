"use client";

import { useEffect, useRef, useState } from "react";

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

const weekdayFormatter = new Intl.DateTimeFormat("et-EE", {
  weekday: "narrow",
  timeZone: "Europe/Tallinn",
});

function ScheduleList({
  id,
  title,
  empty,
  rows,
  showWeekday = false,
}: {
  id: string;
  title: string;
  empty: string;
  showWeekday?: boolean;
  rows: Array<{ id: string; name: string; time: number }>;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const [visibleCount, setVisibleCount] = useState<number | null>(null);
  const hasRows = rows.length > 0;

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(list);
      const rowHeight = Number.parseFloat(
        style.getPropertyValue("--event-schedule-row-height"),
      );
      setVisibleCount(
        style.overflowY === "hidden" && rowHeight > 0
          ? Math.floor(list.clientHeight / rowHeight)
          : null,
      );
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasRows]);

  const visibleRows =
    visibleCount === null ? rows : rows.slice(0, visibleCount);

  return (
    <section className="event-overview-chart" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {hasRows ? (
        <ol className="event-schedule-list" ref={listRef}>
          {visibleRows.map(({ id: sportId, name, time }) => (
            <li key={sportId}>
              <time dateTime={new Date(time).toISOString()}>
                {showWeekday ? weekdayFormatter.format(time) + " " : null}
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
    .sort((a, b) => a.time - b.time);
  const completed = sports
    .flatMap(({ id, name, endsAt }) =>
      endsAt !== null && endsAt <= now ? [{ id, name, time: endsAt }] : [],
    )
    .sort((a, b) => b.time - a.time);

  return (
    <aside className="event-schedule" aria-label="Alade ajakava">
      <ScheduleList
        id="event-upcoming-sports"
        title="Järgmisena algavad alad"
        empty="Ühtegi ala pole enam algamas."
        rows={upcoming}
        showWeekday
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
