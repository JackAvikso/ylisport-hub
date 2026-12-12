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
const stages = [
  { key: "publication", selector: ".event-schedule" },
  {
    key: "performanceRows",
    selector: ".event-chart-performance",
  },
  { key: "activityRanking", selector: ".event-chart-activity" },
  { key: "leaders", selector: ".event-overview-leader-card" },
  { key: "statistics", selector: ".event-stat-grid" },
] as const;
const timing = { pause: 250, timeout: 10_000 };

function select(
  snapshot: DashboardSnapshot,
  key: (typeof stages)[number]["key"],
) {
  switch (key) {
    case "performanceRows":
    case "activityRanking":
      return snapshot.standings[key];
    case "publication":
      return [
        snapshot.podiums,
        snapshot.statistics.sports.map(
          ({
            id,
            name,
            startsAt,
            endsAt,
            publicationState,
            latestPublicationState,
            latestPublishedAt,
          }) => [
            id,
            name,
            startsAt,
            endsAt,
            publicationState,
            latestPublicationState,
            latestPublishedAt,
          ],
        ),
      ];
    case "statistics": {
      const {
        scheduleAsOf: _clock,
        publishedSportIds: _ids,
        ...statistics
      } = snapshot.statistics;
      return statistics;
    }
    default:
      return snapshot[key];
  }
}

function reveal(
  current: DashboardSnapshot,
  next: DashboardSnapshot,
  key: (typeof stages)[number]["key"],
) {
  if (key === "publication") return { ...current, podiums: next.podiums };
  if (key === "performanceRows" || key === "activityRanking") {
    return {
      ...current,
      standings: { ...current.standings, [key]: next.standings[key] },
    };
  }
  return { ...current, [key]: next[key] };
}

type Display = {
  snapshot: DashboardSnapshot;
  schedule: DashboardSnapshot;
  instant: number;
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
}: {
  incoming: DashboardSnapshot;
  children: ReactNode;
}) {
  const [display, setDisplay] = useState<Display>({
    snapshot: incoming,
    schedule: incoming,
    instant: 0,
  });
  const [stage, setStage] = useState<(typeof stages)[number] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [registry] = useState(() => new Set<(selector: string) => boolean>());
  const accepted = useRef(incoming);
  const running = useRef(false);
  const pending = useRef<DashboardSnapshot | null>(null);
  const complete = useRef<(() => void) | null>(null);
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);

  useEffect(() => {
    pending.current = incoming;
    if (running.current) return;
    const run = generation.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    async function play() {
      running.current = true;
      while (pending.current && run === generation.current) {
        const next = pending.current;
        pending.current = null;
        const previous = accepted.current;
        const changed = stages.filter(
          ({ key }) =>
            JSON.stringify(select(previous, key)) !==
            JSON.stringify(select(next, key)),
        );
        for (const [index, item] of changed.entries()) {
          if (reduced.matches) break;
          await new Promise<void>((resolve) => {
            complete.current = resolve;
            setDisplay((current) => ({
              ...current,
              snapshot: reveal(current.snapshot, next, item.key),
              schedule: item.key === "publication" ? next : current.schedule,
            }));
            setStage(item);
          });
          if (run !== generation.current) return;
          setStage(null);
          if (index < changed.length - 1 && !reduced.matches) {
            await new Promise<void>((resolve) => {
              pause.current = setTimeout(resolve, timing.pause);
            });
            if (run !== generation.current) return;
          }
        }
        accepted.current = next;
        setDisplay((current) => ({
          snapshot: next,
          schedule: next,
          instant:
            current.instant + (changed.length && reduced.matches ? 1 : 0),
        }));
      }
      running.current = false;
    }
    void play();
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
        performance.now() - start >= timing.timeout
      )
        reportFinished();
      else frame = requestAnimationFrame(check);
    }
    const timeout = setTimeout(reportFinished, timing.timeout);
    frame = requestAnimationFrame(check);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [stage, display, registry]);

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
      </DisplayContext.Provider>
    </ActivityContext.Provider>
  );
}
