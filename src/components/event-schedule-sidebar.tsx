"use client";

import { useEffect, useRef, useState } from "react";

type ScheduledSport = {
  id: string;
  name: string;
  startsAt: number;
  endsAt: number | null;
  isFinal?: boolean;
  publicationState?: "hidden" | "preliminary" | "final";
  publishedAt?: number | null;
};

type Podium = {
  id: string;
  sportId: string;
  isTeam: boolean;
  category: "M" | "N" | "mixed";
  place: number;
  placeLabel: string;
  name: string;
  school: string | null;
  value: string;
};

const categories = { M: "Mehed", N: "Naised", mixed: "Sega" } as const;

const timeFormatter = new Intl.DateTimeFormat("et-EE", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Tallinn",
});

const publicationTime = new Intl.DateTimeFormat("et-EE", {
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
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
    <section
      className={
        id === "event-upcoming-sports"
          ? "event-overview-chart event-chart-upcoming"
          : "event-overview-chart"
      }
      aria-labelledby={id}
    >
      <h2 id={id}>{title}</h2>
      {hasRows ? (
        <ol className="event-schedule-list" ref={listRef}>
          {visibleRows.map(({ id: sportId, name, time }) => (
            <li key={sportId}>
              <time dateTime={new Date(time).toISOString()}>
                {showWeekday
                  ? weekdayFormatter.format(time).toLocaleUpperCase("et-EE") +
                    " "
                  : null}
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
  podiums,
  upcomingLimit,
  publicationLimit,
}: {
  sports: ScheduledSport[];
  initialNow: number;
  podiums?: Podium[];
  upcomingLimit?: number;
  publicationLimit?: number;
}) {
  const [now, setNow] = useState(initialNow);
  const podiumListRef = useRef<HTMLDivElement>(null);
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
    .filter((sport) => !sport.isFinal && sport.startsAt > now)
    .map(({ id, name, startsAt }) => ({ id, name, time: startsAt }))
    .sort((a, b) => a.time - b.time);
  const completed = sports
    .flatMap(({ id, name, endsAt }) =>
      endsAt !== null && endsAt <= now ? [{ id, name, time: endsAt }] : [],
    )
    .sort((a, b) => b.time - a.time);

  const latestPublications = sports
    .filter(
      ({ publicationState }) =>
        publicationState === "preliminary" || publicationState === "final",
    )
    .sort(
      (a, b) =>
        (b.publishedAt ?? 0) - (a.publishedAt ?? 0) ||
        a.name.localeCompare(b.name, "et"),
    );
  const effectiveUpcomingLimit =
    podiums && latestPublications.length === 0 ? undefined : upcomingLimit;

  useEffect(() => {
    const list = podiumListRef.current;
    if (!list) return;
    const blocks = Array.from(list.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement,
    );
    const updateVisibility = () => {
      const limited = getComputedStyle(list).overflowY === "hidden";
      const bottom = list.getBoundingClientRect().bottom;
      for (const block of blocks) {
        const fits =
          !limited || block.getBoundingClientRect().bottom <= bottom + 0.5;
        block.style.visibility = fits ? "" : "hidden";
      }
    };
    const observer = new ResizeObserver(updateVisibility);
    observer.observe(list);
    for (const block of blocks) observer.observe(block);
    updateVisibility();
    return () => observer.disconnect();
  }, [sports, podiums, publicationLimit]);

  return (
    <aside className="event-schedule" aria-label="Alade ajakava">
      <ScheduleList
        id="event-upcoming-sports"
        title={podiums ? "Järgmisena algamas" : "Algavad alad"}
        empty="Ühtegi ala pole enam algamas."
        rows={upcoming.slice(0, effectiveUpcomingLimit ?? upcoming.length)}
        showWeekday
      />
      {podiums ? (
        <section
          className="event-overview-chart"
          aria-labelledby="event-completed-sports"
        >
          <h2 id="event-completed-sports">Viimati avaldatud</h2>
          <div className="event-podiums" ref={podiumListRef}>
            {latestPublications
              .slice(0, publicationLimit ?? latestPublications.length)
              .map((sport) => {
                const rows = podiums.filter((row) => row.sportId === sport.id);
                const groups = [...new Set(rows.map((row) => row.category))];
                return (
                  <section key={sport.id} className="event-podium">
                    <h3>
                      {sport.name}{" "}
                      <span className="event-podium-heading-meta">
                        (
                        {sport.publicationState === "final"
                          ? "Lõplikud"
                          : "Esialgsed"}
                        {sport.publishedAt != null ? (
                          <>
                            {", "}
                            <time
                              dateTime={new Date(
                                sport.publishedAt,
                              ).toISOString()}
                            >
                              {publicationTime.format(sport.publishedAt)}
                            </time>
                          </>
                        ) : null}
                        )
                      </span>
                    </h3>
                    {groups.length === 0 ? (
                      <p>Esikolmikut pole veel avaldatud.</p>
                    ) : null}
                    <div className="event-podium-categories">
                      {groups.map((category) => (
                        <div key={category}>
                          {category !== "mixed" ? (
                            <h4>{categories[category]}</h4>
                          ) : null}
                          <ol>
                            {rows
                              .filter((row) => row.category === category)
                              .map((row) => (
                                <li key={row.id}>
                                  <span
                                    className="event-podium-place"
                                    data-place={row.place}
                                  >
                                    {row.placeLabel}
                                  </span>
                                  <span
                                    className={
                                      row.isTeam
                                        ? "event-podium-team"
                                        : undefined
                                    }
                                  >
                                    <span
                                      className={
                                        row.isTeam
                                          ? "event-podium-team-name"
                                          : undefined
                                      }
                                      title={row.isTeam ? row.name : undefined}
                                    >
                                      {row.name}
                                    </span>
                                    {row.school ? (
                                      <span
                                        className={
                                          row.isTeam
                                            ? "event-podium-team-school"
                                            : undefined
                                        }
                                      >
                                        {" "}
                                        ({row.school})
                                      </span>
                                    ) : null}
                                  </span>
                                  <strong>{row.value}</strong>
                                </li>
                              ))}
                          </ol>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            {latestPublications.length === 0 ? (
              <p>Ühegi ala tulemusi pole veel avaldatud.</p>
            ) : null}
          </div>
        </section>
      ) : (
        <ScheduleList
          id="event-completed-sports"
          title="Lõppenud alad"
          empty="Ühtegi ala pole ajakava järgi veel lõppenud."
          rows={completed}
          showWeekday
        />
      )}
    </aside>
  );
}
