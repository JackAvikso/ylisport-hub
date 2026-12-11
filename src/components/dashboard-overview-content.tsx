"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { getSharedEventOverview } from "@/reports/shared-event-overview";
import { EventOverviewPanels } from "./event-overview-panels";
import { EventOverviewLeaders } from "./event-overview-leaders";
import { EventScheduleSidebar } from "./event-schedule-sidebar";

type Overview = Awaited<ReturnType<typeof getSharedEventOverview>>;

function fingerprint(overview: Overview) {
  const {
    scheduleAsOf: _clock,
    publishedSportIds: _ids,
    ...statistics
  } = overview.statistics;
  return JSON.stringify([
    statistics,
    overview.standings,
    overview.podiums,
    overview.leaders,
  ]);
}

function previewUpdate(overview: Overview, command: string): Overview {
  const { statistics, standings, leaders } = overview;
  if (command === "popularity" || command === "metrics") {
    const top = [...statistics.sports].sort(
      (a, b) => b.participantCount - a.participantCount,
    );
    if (!top[1]) return overview;
    return {
      ...overview,
      statistics: {
        ...statistics,
        ...(command === "metrics"
          ? {
              participantCount: statistics.participantCount + 12,
              participationCount: statistics.participationCount + 30,
              breakdown: {
                men: {
                  participantCount:
                    statistics.breakdown.men.participantCount + 7,
                  average: (statistics.breakdown.men.average ?? 0) + 0.06,
                },
                women: {
                  participantCount:
                    statistics.breakdown.women.participantCount + 5,
                  average: (statistics.breakdown.women.average ?? 0) + 0.04,
                },
              },
            }
          : {}),
        sports: statistics.sports.map((sport) =>
          sport.id === top[1].id
            ? { ...sport, participantCount: top[0].participantCount + 7 }
            : sport,
        ),
      },
    };
  }
  if (command === "medal-rise") {
    return {
      ...overview,
      leaders: {
        ...leaders,
        medals:
          leaders.medals?.map((group) => {
            const [first, second, ...rest] = group.rows;
            if (!first || !second) return group;
            const addedGold = Math.max(
              1,
              Math.floor((first.points - second.points) / 3) + 1,
            );
            const ranked = [
              {
                ...second,
                gold: second.gold + addedGold,
                points: second.points + addedGold * 3,
              },
              first,
              ...rest,
            ];
            const rows = ranked.map((row) => {
              const start =
                ranked.findIndex((other) => other.points === row.points) + 1;
              const size = ranked.filter(
                (other) => other.points === row.points,
              ).length;
              return {
                ...row,
                place:
                  size === 1
                    ? start + "."
                    : start + ".–" + (start + size - 1) + ".",
              };
            });
            return {
              ...group,
              ranks: {
                ...group.ranks,
                ...Object.fromEntries(
                  rows.map((row) => [
                    row.participantId,
                    Number.parseInt(row.place, 10),
                  ]),
                ),
              },
              rows,
            };
          }) ?? null,
      },
    };
  }
  if (command === "leader-rise" || command === "leader-entry") {
    return {
      ...overview,
      leaders: {
        ...leaders,
        activity:
          leaders.activity?.map((group) => {
            const [first, ...others] = group.rows;
            if (!first || !others[0]) return group;
            const index =
              command === "leader-entry" ? Math.min(2, others.length - 1) : 0;
            const promoted = others[index];
            const outside =
              command === "leader-entry"
                ? Object.entries(group.ranks).find(([, rank]) => rank > 3)
                : undefined;
            const participantId =
              outside?.[0] ??
              (command === "leader-entry" && index < 2
                ? promoted.participantId + "-preview"
                : promoted.participantId);
            return {
              ...group,
              ranks: { ...group.ranks, [participantId]: 1 },
              rows: [
                {
                  ...promoted,
                  participantId,
                  fullName:
                    outside || participantId !== promoted.participantId
                      ? "Prooviosaleja"
                      : promoted.fullName,
                  total: first.total + 2,
                  place: "1.",
                },
                ...[first, ...others.filter((_, n) => n !== index)].map(
                  (row, i) => ({
                    ...row,
                    place:
                      row.total === first.total && i > 0
                        ? "2.–3."
                        : String(i + 2) + ".",
                  }),
                ),
              ],
            };
          }) ?? null,
      },
    };
  }
  if (command !== "publication" && command !== "hundred") return overview;
  const podiumIds = new Set(overview.podiums.map((row) => row.sportId));
  const now = new Date();
  const template = statistics.sports[0];
  const sample =
    command === "publication" && template
      ? {
          ...template,
          id: "preview-sport-" + now.getTime(),
          name: "Prooviala",
          participantCount: 0,
        }
      : null;
  const candidate =
    sample ??
    statistics.sports.find(
      (sport) => sport.latestPublicationState === "hidden",
    );
  const sourceSports = sample
    ? [...statistics.sports, sample]
    : statistics.sports;
  const sports = sourceSports.map((sport) =>
    command === "hundred" || sport.id === candidate?.id
      ? {
          ...sport,
          publicationState: "final" as const,
          latestPublicationState: "final" as const,
          latestPublishedAt:
            sport.id === candidate?.id ? now : (sport.latestPublishedAt ?? now),
          status: "final" as const,
        }
      : sport,
  );
  const previewPodiums =
    candidate && !podiumIds.has(candidate.id)
      ? [
          ...overview.podiums,
          ...(["M", "N"] as const).flatMap((category) =>
            ([1, 2, 3] as const).map((place) => ({
              id: "preview-" + candidate.id + "-" + category + "-" + place,
              sportId: candidate.id,
              isTeam: true,
              category,
              place,
              placeLabel: place + ".",
              name: "Proovivõistkond " + place,
              school: null,
              value: place + ". koht",
            })),
          ),
        ]
      : overview.podiums;
  const performance = standings.performanceRows;
  const performanceRows =
    performance && performance.length >= 2
      ? [
          {
            ...performance[1],
            place: performance[0].place,
            total: performance[0].total + 5.5,
          },
          { ...performance[0], place: performance[1].place },
          ...performance.slice(2),
        ]
      : performance;
  const activityRanking = standings.activityRanking;
  const included = activityRanking?.included;
  return previewUpdate(
    {
      ...overview,
      podiums: previewPodiums,
      statistics: {
        ...statistics,
        sports,
        publishedCount: sports.filter(
          (sport) => sport.publicationState !== "hidden",
        ).length,
        participationCount: statistics.participationCount + 12,
        breakdown: {
          men: {
            ...statistics.breakdown.men,
            average: (statistics.breakdown.men.average ?? 0) + 0.03,
          },
          women: {
            ...statistics.breakdown.women,
            average: (statistics.breakdown.women.average ?? 0) + 0.02,
          },
        },
      },
      standings: {
        performanceRows,
        activityRanking:
          activityRanking && included && included.length >= 2
            ? {
                ...activityRanking,
                included: [
                  {
                    ...included[1],
                    place: included[0].place,
                    placeTo: included[0].placeTo,
                    activity: included[0].activity + 0.08,
                  },
                  {
                    ...included[0],
                    place: included[1].place,
                    placeTo: included[1].placeTo,
                  },
                  ...included.slice(2),
                ],
              }
            : activityRanking,
      },
    },
    "leader-rise",
  );
}

export function DashboardOverviewContent({
  overview,
  resultsCard,
}: {
  overview: Overview;
  resultsCard: ReactNode;
}) {
  const [standings, setStandings] = useState(overview.standings);
  const [statistics, setStatistics] = useState(overview.statistics);
  const [schedule, setSchedule] = useState(overview);
  const [leaders, setLeaders] = useState(overview.leaders);
  const accepted = useRef(overview);
  const queue = useRef<Overview[]>([]);
  const latest = useRef(overview);
  const lastSignature = useRef(fingerprint(overview));
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const play = useCallback(function play() {
    if (busy.current) return;
    const next = queue.current.shift();
    if (!next) return;
    busy.current = true;
    const previous = accepted.current;
    accepted.current = next;
    setStandings(next.standings);
    setStatistics(next.statistics);
    const oldSports = new Map(
      previous.statistics.sports.map((sport) => [sport.id, sport]),
    );
    const changedPublications = next.statistics.sports
      .filter(
        (sport) =>
          sport.latestPublicationState !== "hidden" &&
          (sport.latestPublicationState !==
            oldSports.get(sport.id)?.latestPublicationState ||
            sport.latestPublishedAt?.getTime() !==
              oldSports.get(sport.id)?.latestPublishedAt?.getTime()),
      )
      .sort(
        (a, b) =>
          (a.latestPublishedAt?.getTime() ?? 0) -
          (b.latestPublishedAt?.getTime() ?? 0),
      );

    const later = (delay: number, run: () => void) => {
      timers.current.push(setTimeout(run, delay));
    };
    const pending = new Set(changedPublications.map((sport) => sport.id));
    const publicationDelay = (index: number) => 1050 + index * 3000;
    for (const [index, published] of changedPublications.entries()) {
      later(publicationDelay(index), () => {
        pending.delete(published.id);
        setSchedule({
          ...next,
          statistics: {
            ...next.statistics,
            sports: next.statistics.sports.flatMap((sport) => {
              if (!pending.has(sport.id)) return [sport];
              const old = oldSports.get(sport.id);
              return old ? [old] : [];
            }),
          },
        });
      });
    }
    if (!changedPublications.length) setSchedule(next);
    later(changedPublications.length ? 2800 : 0, () =>
      setLeaders(next.leaders),
    );
    later(
      Math.max(6500, publicationDelay(changedPublications.length - 1) + 3000),
      () => {
        timers.current = [];
        busy.current = false;
        play();
      },
    );
  }, []);

  const enqueue = useCallback(
    (next: Overview) => {
      const signature = fingerprint(next);
      if (lastSignature.current === signature) return;
      lastSignature.current = signature;
      latest.current = next;
      queue.current.push(next);
      play();
    },
    [play],
  );

  useEffect(() => enqueue(overview), [enqueue, overview]);
  useEffect(() => {
    function preview(event: Event) {
      if (event instanceof CustomEvent && typeof event.detail === "string") {
        enqueue(previewUpdate(latest.current, event.detail));
      }
    }
    if (process.env.NODE_ENV === "development")
      window.addEventListener("standing-preview", preview);
    return () => {
      window.removeEventListener("standing-preview", preview);
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
      busy.current = false;
    };
  }, [enqueue]);

  return (
    <div className="event-overview-layout">
      <EventOverviewPanels
        statistics={{ ...statistics, detailedCards: true }}
        standings={standings}
      />
      <EventScheduleSidebar
        initialNow={schedule.statistics.scheduleAsOf}
        podiums={schedule.podiums}
        resultsCard={resultsCard}
        sports={schedule.statistics.sports.map((sport) => ({
          id: sport.id,
          name: sport.name,
          startsAt: sport.startsAt.getTime(),
          endsAt: sport.endsAt?.getTime() ?? null,
          isFinal: sport.publicationState === "final",
          publicationState: sport.latestPublicationState,
          publishedAt: sport.latestPublishedAt?.getTime() ?? null,
        }))}
      />
      <EventOverviewLeaders leaders={leaders} />
    </div>
  );
}
