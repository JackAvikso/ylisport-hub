"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { usePublicationBelt } from "./use-publication-belt";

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
  const hasRows = rows.length > 0;

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const updateVisibility = () => {
      const limited = getComputedStyle(list).overflowY === "hidden";
      const bottom = list.getBoundingClientRect().bottom;
      for (const row of list.children) {
        if (row instanceof HTMLElement) {
          const fits =
            !limited || row.getBoundingClientRect().bottom <= bottom + 0.5;
          row.style.visibility = fits ? "" : "hidden";
        }
      }
    };
    const observer = new ResizeObserver(updateVisibility);
    observer.observe(list);
    for (const row of list.children) observer.observe(row);
    updateVisibility();
    return () => observer.disconnect();
  }, [rows]);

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
          {rows.map(({ id: sportId, name, time }) => (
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
  resultsCard,
}: {
  sports: ScheduledSport[];
  initialNow: number;
  podiums?: Podium[];
  upcomingLimit?: number;
  publicationLimit?: number;
  resultsCard?: ReactNode;
}) {
  const [now, setNow] = useState(initialNow);
  const scheduleRef = useRef<HTMLElement>(null);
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
  const showPublications =
    podiums && (latestPublications.length > 0 || upcoming.length === 0);
  const effectiveUpcomingLimit =
    podiums && !showPublications ? undefined : upcomingLimit;
  const effectivePublicationLimit =
    upcoming.length > 0 ? publicationLimit : undefined;

  const { rows: shownPublications, track: podiumTrackRef } = usePublicationBelt(
    latestPublications
      .slice(0, effectivePublicationLimit ?? latestPublications.length)
      .map((sport) => ({
        ...sport,
        sportId: sport.id,
        id: sport.id + ":" + sport.publishedAt,
        podiumRows: podiums?.filter((row) => row.sportId === sport.id) ?? [],
      })),
    podiumListRef,
  );

  useEffect(() => {
    const schedule = scheduleRef.current;
    const latest = podiumListRef.current;
    const top = schedule?.querySelector<HTMLElement>(".event-schedule-top");
    if (!schedule?.closest(".public-event-dashboard") || !top || !latest)
      return;

    const upcomingList = top.querySelector<HTMLElement>(".event-schedule-list");
    const upcomingSection = top.querySelector<HTMLElement>(
      ".event-chart-upcoming",
    );
    const qr = top.querySelector<HTMLImageElement>(".event-results-qr img");
    const qrContent = qr?.closest("a");
    const latestSection = latest.parentElement;
    if (!upcomingSection || !latestSection) return;

    function contentHeight(list: HTMLElement) {
      if (list === latest) return podiumTrackRef.current?.scrollHeight ?? 0;
      const last = list.lastElementChild;
      return last
        ? last.getBoundingClientRect().bottom - list.getBoundingClientRect().top
        : 0;
    }

    function panelHeight(
      panel: HTMLElement,
      content: HTMLElement,
      height: number,
    ) {
      return (
        panel.getBoundingClientRect().height -
        content.getBoundingClientRect().height +
        height
      );
    }

    const updateSplit = () => {
      if (latest.dataset.beltMoving) return;
      const gap = Number.parseFloat(getComputedStyle(schedule).rowGap) || 0;
      const available = schedule.clientHeight - gap;
      if (available <= 0) return;
      const half = available / 2;
      const upcomingHeight = upcomingList
        ? panelHeight(
            upcomingSection,
            upcomingList,
            contentHeight(upcomingList),
          )
        : panelHeight(
            upcomingSection,
            upcomingSection,
            Array.from(upcomingSection.children).reduce(
              (sum, child) => sum + child.getBoundingClientRect().height,
              0,
            ),
          ) +
          2 *
            (Number.parseFloat(getComputedStyle(upcomingSection).paddingTop) ||
              0);
      const qrHeight =
        qr && qrContent && qrContent.parentElement
          ? panelHeight(
              qrContent.parentElement,
              qrContent,
              qr.getBoundingClientRect().width,
            )
          : 0;
      const topHeight = Math.max(upcomingHeight, qrHeight);
      const latestHeight = panelHeight(
        latestSection,
        latest,
        contentHeight(latest),
      );
      const split =
        topHeight < half
          ? topHeight
          : latestHeight < half
            ? available - latestHeight
            : half;
      const boundedSplit = qrHeight > 0 ? Math.min(split, qrHeight) : split;
      schedule.style.setProperty(
        "--dashboard-schedule-top-height",
        `${Math.ceil(boundedSplit)}px`,
      );
    };

    const observer = new ResizeObserver(updateSplit);
    observer.observe(schedule);
    for (const element of [
      ...top.querySelectorAll("h2, li, img"),
      ...latest.children,
    ]) {
      observer.observe(element);
    }
    updateSplit();
    return () => {
      observer.disconnect();
      if (!latest.dataset.beltMoving)
        schedule.style.removeProperty("--dashboard-schedule-top-height");
    };
  }, [sports, podiums, upcoming.length, showPublications, shownPublications]);

  const upcomingCard = (
    <ScheduleList
      id="event-upcoming-sports"
      title={podiums ? "Järgmisena algamas" : "Algavad alad"}
      empty="Ühtegi ala pole enam algamas."
      rows={upcoming.slice(0, effectiveUpcomingLimit ?? upcoming.length)}
      showWeekday
    />
  );

  return (
    <aside
      ref={scheduleRef}
      className="event-schedule"
      aria-label="Alade ajakava"
      data-upcoming-empty={upcoming.length === 0 || undefined}
    >
      {resultsCard ? (
        <div className="event-schedule-top">
          {upcomingCard}
          {resultsCard}
        </div>
      ) : (
        upcomingCard
      )}

      {podiums && showPublications ? (
        <section
          className="event-overview-chart event-schedule-publications"
          aria-labelledby="event-completed-sports"
        >
          <h2 id="event-completed-sports">Viimati avaldatud</h2>
          <div className="event-podiums" ref={podiumListRef}>
            <div className="event-podium-belt" ref={podiumTrackRef}>
              {shownPublications.map((sport) => {
                const rows = sport.podiumRows;
                const groups = [...new Set(rows.map((row) => row.category))];
                return (
                  <section
                    key={sport.id}
                    className="event-podium"
                    data-publication-id={sport.id}
                  >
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
            </div>
            {latestPublications.length === 0 ? (
              <p>Ühegi ala tulemusi pole veel avaldatud.</p>
            ) : null}
          </div>
        </section>
      ) : !podiums ? (
        <ScheduleList
          id="event-completed-sports"
          title="Lõppenud alad"
          empty="Ühtegi ala pole ajakava järgi veel lõppenud."
          rows={completed}
          showWeekday
        />
      ) : null}
    </aside>
  );
}
