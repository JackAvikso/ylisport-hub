"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  DashboardConductor,
  useDashboardDisplay,
  type DashboardSnapshot as Overview,
} from "./dashboard-conductor";
import { EventOverviewPanels } from "./event-overview-panels";
import { EventOverviewLeaders } from "./event-overview-leaders";
import { EventScheduleSidebar } from "./event-schedule-sidebar";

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
            const promoted = rest[0] ?? second;
            const addedGold = Math.max(
              1,
              Math.floor((first.points - promoted.points) / 3) + 1,
            );
            const ranked = [
              {
                ...promoted,
                gold: promoted.gold + addedGold,
                points: promoted.points + addedGold * 3,
              },
              first,
              ...[second, ...rest].filter((row) => row !== promoted),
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
    performance
      ?.map((row, index) => {
        const affected = Math.min(8, performance.length);
        if (index >= affected) return row;
        return {
          ...row,
          place: affected - index + ".",
          total:
            Math.max(...performance.map((school) => school.total)) +
            (index + 1) * 7.5,
        };
      })
      .sort((left, right) => right.total - left.total) ?? performance;
  const activityRanking = standings.activityRanking;
  const included = activityRanking?.included;
  const activityRows = included
    ?.map((row, index) => {
      const affected = Math.min(8, included.length);
      if (index >= affected) return row;
      const participantCount = Math.max(1, row.participantCount);
      const participationCount = Math.ceil(
        (Math.max(...included.map((school) => school.activity)) + index + 1) *
          participantCount,
      );
      return {
        ...row,
        place: affected - index,
        placeTo: affected - index,
        participantCount,
        participationCount,
        activity: participationCount / participantCount,
      };
    })
    .sort((left, right) => right.activity - left.activity);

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
          activityRanking && activityRows
            ? { ...activityRanking, included: activityRows }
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
  const [preview, setPreview] = useState<Overview | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    function handlePreview() {
      setPreview((current) => {
        const published = previewUpdate(current ?? overview, "publication");
        const medals = previewUpdate(published, "medal-rise");
        const leaders = previewUpdate(medals, "leader-entry");
        return previewUpdate(leaders, "metrics");
      });
    }
    window.addEventListener("dashboard-preview-all", handlePreview);
    return () =>
      window.removeEventListener("dashboard-preview-all", handlePreview);
  }, [overview]);

  return (
    <DashboardConductor incoming={preview ?? overview}>
      <DashboardBlocks resultsCard={resultsCard} />
    </DashboardConductor>
  );
}

function DashboardBlocks({ resultsCard }: { resultsCard: ReactNode }) {
  const { snapshot, schedule, instant } = useDashboardDisplay();
  return (
    <>
      <EventOverviewPanels
        key={"panels-" + instant}
        statistics={{ ...snapshot.statistics, detailedCards: true }}
        standings={snapshot.standings}
      />
      <EventScheduleSidebar
        key={"schedule-" + instant}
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
      <EventOverviewLeaders
        key={"leaders-" + instant}
        leaders={snapshot.leaders}
      />
    </>
  );
}
