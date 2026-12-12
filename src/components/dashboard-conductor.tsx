"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { getSharedEventOverview } from "@/reports/shared-event-overview";

export type DashboardSnapshot = Awaited<
  ReturnType<typeof getSharedEventOverview>
>;
type Mode = "full" | "short" | "rapid";
type StageKey =
  | "publication"
  | "publishedResults"
  | "statistics"
  | "leaderMedalsMen"
  | "leaderMedalsWomen"
  | "leaderActivityMen"
  | "leaderActivityWomen"
  | "leadersComplete"
  | "activityRanking"
  | "performanceRows"
  | "rapidFinal";
type Stage = { key: StageKey; selector: string; waterfall?: boolean };
type QueueEntry = {
  snapshot: DashboardSnapshot;
  signature: string;
  queuedAt: number;
  waitedInQueue: boolean;
  forceRapid?: boolean;
};

const normalStages: Stage[] = [
  { key: "publication", selector: ".event-schedule-publications" },
  { key: "publishedResults", selector: ".event-stat-publication" },
  {
    key: "statistics",
    selector:
      ".event-stat-grid > .event-stat-card:not(.event-stat-publication)",
  },
  {
    key: "leaderMedalsMen",
    selector:
      '.event-overview-leader-card[data-dashboard-leader-group="medals-m"]',
    waterfall: true,
  },
  {
    key: "leaderMedalsWomen",
    selector:
      '.event-overview-leader-card[data-dashboard-leader-group="medals-n"]',
    waterfall: true,
  },
  {
    key: "leaderActivityMen",
    selector:
      '.event-overview-leader-card[data-dashboard-leader-group="activity-m"]',
    waterfall: true,
  },
  {
    key: "leaderActivityWomen",
    selector:
      '.event-overview-leader-card[data-dashboard-leader-group="activity-n"]',
    waterfall: true,
  },
  { key: "leadersComplete", selector: ".event-overview-leader-card" },
  { key: "activityRanking", selector: ".event-chart-activity" },
  { key: "performanceRows", selector: ".event-chart-performance" },
];
const rapidStages: Stage[] = [
  normalStages[0],
  normalStages[1],
  normalStages[8],
  normalStages[9],
  {
    key: "rapidFinal",
    selector: ".event-stat-grid, .event-overview-leader-card",
  },
];
const queueLagLimitMs = 60_000;
const stageTimeout: Record<Mode, number> = {
  full: 10_000,
  short: 6_000,
  rapid: 2_500,
};

type LeaderKey = "medals" | "activity";
type Sex = "M" | "N";

function replaceLeaderGroup<T extends { sex: Sex }>(
  current: T[] | null,
  next: T[] | null,
  sex: Sex,
) {
  const updated = next?.find((group) => group.sex === sex);
  const groups = current?.filter((group) => group.sex !== sex) ?? [];
  if (updated) groups.push(updated);
  groups.sort((left, right) => left.sex.localeCompare(right.sex));
  return groups.length ? groups : null;
}

function select(snapshot: DashboardSnapshot, key: StageKey): unknown {
  if (key === "performanceRows" || key === "activityRanking")
    return snapshot.standings[key];
  if (key === "publication")
    return [
      snapshot.podiums,
      snapshot.statistics.sports.map(
        ({
          id,
          name,
          startsAt,
          endsAt,
          latestPublicationState,
          latestPublishedAt,
        }) => [
          id,
          name,
          startsAt,
          endsAt,
          latestPublicationState,
          latestPublishedAt,
        ],
      ),
    ];
  if (key === "publishedResults")
    return [
      snapshot.statistics.publishedCount,
      snapshot.statistics.confirmedCount,
      snapshot.statistics.sports.map(
        ({ id, publicationState, latestPublicationState, status }) => [
          id,
          publicationState,
          latestPublicationState,
          status,
        ],
      ),
    ];
  if (key === "leaderMedalsMen")
    return snapshot.leaders.medals?.find(({ sex }) => sex === "M") ?? null;
  if (key === "leaderMedalsWomen")
    return snapshot.leaders.medals?.find(({ sex }) => sex === "N") ?? null;
  if (key === "leaderActivityMen")
    return snapshot.leaders.activity?.find(({ sex }) => sex === "M") ?? null;
  if (key === "leaderActivityWomen")
    return snapshot.leaders.activity?.find(({ sex }) => sex === "N") ?? null;
  if (key === "leadersComplete") return snapshot.leaders;
  if (key === "rapidFinal") return [snapshot.leaders, snapshot.statistics];
  if (key === "statistics") {
    const { participantCount, participationCount, breakdown, sports } =
      snapshot.statistics;
    return [
      participantCount,
      participationCount,
      breakdown,
      sports.map(({ id, name, participantCount: count }) => [id, name, count]),
    ];
  }
  return null;
}

function snapshotSignature(snapshot: DashboardSnapshot) {
  return JSON.stringify([
    ...normalStages.map(({ key }) => select(snapshot, key)),
    select(snapshot, "rapidFinal"),
  ]);
}

function reveal(
  current: DashboardSnapshot,
  next: DashboardSnapshot,
  key: StageKey,
) {
  if (key === "publication") return { ...current, podiums: next.podiums };
  if (key === "publishedResults") {
    const sports = next.statistics.sports.map((sport) => {
      const previous = current.statistics.sports.find(
        (item) => item.id === sport.id,
      );
      return previous
        ? {
            ...previous,
            publicationState: sport.publicationState,
            latestPublicationState: sport.latestPublicationState,
            latestPublishedAt: sport.latestPublishedAt,
            status: sport.status,
          }
        : { ...sport, participantCount: 0 };
    });
    return {
      ...current,
      statistics: {
        ...current.statistics,
        publishedCount: next.statistics.publishedCount,
        confirmedCount: next.statistics.confirmedCount,
        sports,
      },
    };
  }
  if (key === "leadersComplete") return current;
  if (key.startsWith("leader")) {
    const leaderKey: LeaderKey = key.includes("Medals") ? "medals" : "activity";
    const sex: Sex = key.endsWith("Men") ? "M" : "N";
    if (leaderKey === "medals") {
      return {
        ...current,
        leaders: {
          ...current.leaders,
          medals: replaceLeaderGroup(
            current.leaders.medals,
            next.leaders.medals,
            sex,
          ),
        },
      };
    }
    return {
      ...current,
      leaders: {
        ...current.leaders,
        activity: replaceLeaderGroup(
          current.leaders.activity,
          next.leaders.activity,
          sex,
        ),
      },
    };
  }
  if (key === "performanceRows" || key === "activityRanking")
    return {
      ...current,
      standings: { ...current.standings, [key]: next.standings[key] },
    };
  if (key === "statistics" || key === "rapidFinal") {
    const sports = next.statistics.sports.map((sport) => {
      const previous = current.statistics.sports.find(
        (item) => item.id === sport.id,
      );
      return previous
        ? {
            ...previous,
            name: sport.name,
            participantCount: sport.participantCount,
          }
        : sport;
    });
    const statistics =
      key === "rapidFinal"
        ? { ...current.statistics, ...next.statistics }
        : {
            ...current.statistics,
            participantCount: next.statistics.participantCount,
            participationCount: next.statistics.participationCount,
            breakdown: next.statistics.breakdown,
            sports,
          };
    const leaders = key === "rapidFinal" ? next.leaders : current.leaders;
    return { ...current, statistics, leaders };
  }
  return current;
}

type Display = {
  snapshot: DashboardSnapshot;
  schedule: DashboardSnapshot;
  instant: number;
  mode: Mode;
  animating: boolean;
};
const DisplayContext = createContext<Display | null>(null);
const ActivityContext = createContext<Set<
  (selector: string) => boolean
> | null>(null);

export function useDashboardDisplay() {
  const display = useContext(DisplayContext);
  if (!display) throw new Error("Dashboard conductor is missing");
  return display;
}

export function useDashboardAnimationMode(): Mode {
  return useContext(DisplayContext)?.mode ?? "full";
}

export function useDashboardAnimationPending(
  isPending: (selector: string) => boolean,
) {
  const registry = useContext(ActivityContext);
  useEffect(() => {
    registry?.add(isPending);
    return () => {
      registry?.delete(isPending);
    };
  }, [registry, isPending]);
}

export function DashboardConductor({
  incoming,
  children,
  maxQueueLagMs = queueLagLimitMs,
}: {
  incoming: DashboardSnapshot;
  children: ReactNode;
  maxQueueLagMs?: number;
}) {
  const [display, setDisplay] = useState<Display>({
    snapshot: incoming,
    schedule: incoming,
    instant: 0,
    mode: "full",
    animating: false,
  });
  const [stage, setStage] = useState<Stage | null>(null);
  const [stageLimit, setStageLimit] = useState(stageTimeout.full);
  const [queuedCount, setQueuedCount] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const [registry] = useState(() => new Set<(selector: string) => boolean>());
  const accepted = useRef(incoming);
  const queue = useRef<QueueEntry[]>([]);
  const lastSignature = useRef(snapshotSignature(incoming));
  const running = useRef(false);
  const complete = useRef<(() => void) | null>(null);
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);

  useEffect(() => {
    const signature = snapshotSignature(incoming);
    if (signature === lastSignature.current) return;
    lastSignature.current = signature;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      generation.current++;
      const currentGeneration = generation.current;
      complete.current?.();
      complete.current = null;
      if (pause.current !== null) clearTimeout(pause.current);
      queue.current = [];
      accepted.current = incoming;
      running.current = false;
      queueMicrotask(() => {
        if (generation.current !== currentGeneration) return;
        setQueuedCount(0);
        setStage(null);
        setDisplay((current) => ({
          snapshot: incoming,
          schedule: incoming,
          instant: current.instant + 1,
          mode: "full",
          animating: false,
        }));
      });
      return;
    }
    const alreadyQueued = queue.current.some(
      (entry) => entry.signature === signature,
    );
    if (alreadyQueued) return;
    queue.current.push({
      snapshot: incoming,
      signature,
      queuedAt: Date.now(),
      waitedInQueue: running.current || queue.current.length > 0,
    });
    setQueuedCount(queue.current.length);
    if (running.current) return;

    const run = generation.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    async function play() {
      running.current = true;
      setDisplay((current) => ({ ...current, animating: true }));
      while (queue.current.length > 0 && run === generation.current) {
        let entry = queue.current.shift()!;
        const oldestQueuedAt = Math.min(
          entry.queuedAt,
          ...queue.current.map(({ queuedAt }) => queuedAt),
        );
        if (Date.now() - oldestQueuedAt >= maxQueueLagMs) {
          entry = {
            ...(queue.current.at(-1) ?? entry),
            forceRapid: true,
          };
          queue.current = [];
        }
        setQueuedCount(queue.current.length);
        const previous = accepted.current;
        const mode: Mode = entry.forceRapid
          ? "rapid"
          : !entry.waitedInQueue
            ? "full"
            : queue.current.length >= 1
              ? "rapid"
              : "short";
        setDisplay((current) => ({ ...current, mode, animating: true }));
        const stageList = mode === "rapid" ? rapidStages : normalStages;
        const newPublicationCount = entry.snapshot.statistics.sports.filter(
          (sport) =>
            sport.latestPublishedAt != null &&
            sport.latestPublishedAt !==
              previous.statistics.sports.find((old) => old.id === sport.id)
                ?.latestPublishedAt,
        ).length;
        const changed = stageList.filter(
          ({ key }) =>
            JSON.stringify(select(previous, key)) !==
            JSON.stringify(select(entry.snapshot, key)),
        );
        for (const [index, item] of changed.entries()) {
          if (reduced.matches) break;
          const limit = stageTimeout[mode];
          const podiumQueueWait =
            newPublicationCount *
              (mode === "full" ? 3000 : mode === "short" ? 1500 : 800) +
            (mode === "full" ? 1500 : mode === "short" ? 1000 : 600) +
            1000;
          setStageLimit(
            item.key === "publication"
              ? Math.max(limit, podiumQueueWait)
              : limit,
          );
          if (item.waterfall) {
            setDisplay((current) => ({
              ...current,
              snapshot: reveal(current.snapshot, entry.snapshot, item.key),
            }));
            setStage(item);
            const following = changed[index + 1];
            if (following?.waterfall) {
              await new Promise<void>((resolve) => {
                pause.current = setTimeout(
                  resolve,
                  mode === "full" ? 350 : 180,
                );
              });
              if (run !== generation.current) return;
            }
            continue;
          }
          await new Promise<void>((resolve) => {
            complete.current = resolve;
            setDisplay((current) => ({
              ...current,
              snapshot: reveal(current.snapshot, entry.snapshot, item.key),
              schedule:
                item.key === "publication" ? entry.snapshot : current.schedule,
            }));
            setStage(item);
          });
          if (run !== generation.current) return;
          setStage(null);
          if (index < changed.length - 1 && mode !== "rapid") {
            await new Promise<void>((resolve) => {
              pause.current = setTimeout(resolve, mode === "full" ? 250 : 80);
            });
            if (run !== generation.current) return;
          }
        }
        accepted.current = entry.snapshot;
        setDisplay((current) => ({
          snapshot: entry.snapshot,
          schedule: entry.snapshot,
          instant: current.instant,
          mode: "full",
          animating: queue.current.length > 0,
        }));
      }
      running.current = false;
      setDisplay((current) => ({ ...current, animating: false }));
    }
    void play();
  }, [incoming, maxQueueLagMs]);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function onMotionChange() {
      if (!media.matches) return;
      generation.current++;
      complete.current?.();
      complete.current = null;
      if (pause.current !== null) clearTimeout(pause.current);
      const latest = queue.current.at(-1)?.snapshot ?? incoming;
      queue.current = [];
      setQueuedCount(0);
      accepted.current = latest;
      lastSignature.current = snapshotSignature(latest);
      running.current = false;
      setStage(null);
      setDisplay((current) => ({
        snapshot: latest,
        schedule: latest,
        instant: current.instant + 1,
        mode: "full",
        animating: false,
      }));
    }
    media.addEventListener("change", onMotionChange);
    return () => media.removeEventListener("change", onMotionChange);
  }, [incoming]);

  useEffect(() => {
    if (!stage) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const start = performance.now();
    let frame = 0;
    let quietFrames = 0;
    function reportFinished() {
      const resolve = complete.current;
      complete.current = null;
      resolve?.();
    }
    function check() {
      const animations = [
        ...(root.current?.querySelectorAll(stage!.selector) ?? []),
      ].flatMap((element) => element.getAnimations({ subtree: true }));
      const busy =
        [...registry].some((isPending) => isPending(stage!.selector)) ||
        animations.some(
          ({ playState, pending }) => pending || playState === "running",
        );
      quietFrames = busy ? 0 : quietFrames + 1;
      if (
        quietFrames >= 3 ||
        reduced.matches ||
        performance.now() - start >= stageLimit
      )
        reportFinished();
      else frame = requestAnimationFrame(check);
    }
    const timeout = setTimeout(reportFinished, stageLimit);
    frame = requestAnimationFrame(check);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [stage, stageLimit, display, registry]);

  useEffect(
    () => () => {
      generation.current++;
      running.current = false;
      complete.current?.();
      complete.current = null;
      if (pause.current !== null) clearTimeout(pause.current);
    },
    [],
  );

  return (
    <ActivityContext.Provider value={registry}>
      <DisplayContext.Provider value={display}>
        <div ref={root} className="event-overview-layout">
          {children}
        </div>
        {queuedCount > 0 ? (
          <div
            aria-live="polite"
            aria-label={`${queuedCount} värskendust ootel`}
            style={{
              position: "fixed",
              right: 12,
              bottom: 12,
              zIndex: 50,
              padding: "5px 9px",
              borderRadius: 999,
              background: "rgba(18, 20, 30, .78)",
              color: "#d8d1e8",
              fontSize: 12,
              lineHeight: 1.2,
              pointerEvents: "none",
            }}
          >
            +{queuedCount} ootel
          </div>
        ) : null}
      </DisplayContext.Provider>
    </ActivityContext.Provider>
  );
}
