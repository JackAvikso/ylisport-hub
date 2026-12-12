"use client";

import { useDashboardAnimationPending } from "./dashboard-conductor";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export type StandingRow = {
  id: string;
  name: string;
  place: string;
  score: number;
  counts?: [number, number];
};

type Frame = {
  rows: StandingRow[];
  motion?: { positions: Map<string, number>; scores: Map<string, number> };
};

const preparationMs = 500;
const movementMs = 2300;
const settleMs = 1000;
const pauseMs = 2300;
const points = new Intl.NumberFormat("et-EE", { maximumFractionDigits: 1 });
const activity = new Intl.NumberFormat("et-EE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function rank(row: StandingRow) {
  return Number.parseInt(row.place, 10);
}

function keepTieOrder(previous: StandingRow[], incoming: StandingRow[]) {
  const priorIndex = new Map(previous.map((row, index) => [row.id, index]));
  return [...incoming].sort((a, b) => {
    const difference = rank(a) - rank(b);
    if (difference) return difference;
    return (
      (priorIndex.get(a.id) ?? Infinity) - (priorIndex.get(b.id) ?? Infinity)
    );
  });
}

export function AnimatedSchoolStandingRows({
  rows,
  kind,
}: {
  rows: StandingRow[];
  kind: "activity" | "performance";
}) {
  const [frame, setFrame] = useState<Frame>({ rows });
  const [highlights, setHighlights] = useState<Map<string, number>>(new Map());
  const [markers, setMarkers] = useState<Map<string, number>>(new Map());
  const displayed = useRef(rows);
  const activeTarget = useRef<StandingRow[] | null>(null);
  const lastReceived = useRef(JSON.stringify(rows));
  const queue = useRef<StandingRow[][]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useDashboardAnimationPending(
    (selector) =>
      Boolean(body.current?.closest(selector)) &&
      (activeTarget.current !== null || queue.current.length > 0),
  );
  const body = useRef<HTMLTableSectionElement>(null);
  const format = kind === "activity" ? activity : points;

  const playNext = useCallback(function playNext() {
    if (timer.current !== null) return;
    let snapshot = queue.current.shift();
    while (snapshot) {
      const previous = displayed.current;
      const next = keepTieOrder(previous, snapshot);
      if (JSON.stringify(previous) === JSON.stringify(next)) {
        snapshot = queue.current.shift();
        continue;
      }
      const oldRows = new Map(previous.map((row) => [row.id, row]));
      const changes = new Map<string, number>();
      for (const row of next) {
        const old = oldRows.get(row.id);
        const change = old ? rank(old) - rank(row) : 0;
        if (change) changes.set(row.id, change);
      }
      const reordered = next.some(
        (row, index) => row.id !== previous[index]?.id,
      );
      const sameSchools =
        next.length === previous.length &&
        next.every((row) => oldRows.has(row.id));
      const commit = (motion?: Frame["motion"]) => {
        displayed.current = next;
        activeTarget.current = null;
        setFrame({ rows: next, motion });
      };

      setMarkers(changes);
      if (!reordered || !changes.size || !sameSchools) {
        commit();
        snapshot = queue.current.shift();
        continue;
      }

      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      activeTarget.current = next;
      setHighlights(changes);

      timer.current = setTimeout(() => {
        const positions = new Map<string, number>();
        if (!reduce) {
          for (const row of body.current?.rows ?? []) {
            if (row.dataset.schoolId) {
              positions.set(
                row.dataset.schoolId,
                row.getBoundingClientRect().top,
              );
            }
          }
        }
        commit(
          reduce
            ? undefined
            : {
                positions,
                scores: new Map(previous.map((row) => [row.id, row.score])),
              },
        );

        timer.current = setTimeout(
          () => {
            setHighlights(new Map());
            timer.current = setTimeout(() => {
              timer.current = null;
              playNext();
            }, settleMs + pauseMs);
          },
          reduce ? 500 : movementMs,
        );
      }, preparationMs);
      return;
    }
  }, []);

  useEffect(() => {
    const signature = JSON.stringify(rows);
    if (lastReceived.current === signature) return;
    lastReceived.current = signature;
    queue.current.push(rows);
    playNext();
  }, [rows, playNext]);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    function preview(event: Event) {
      if (!(event instanceof CustomEvent)) return;
      const previous =
        queue.current.at(-1) ?? activeTarget.current ?? displayed.current;
      let next = previous;
      const bump = kind === "activity" ? 0.1 : 5;
      if (event.detail === "multiple" && previous.length >= 4) {
        const firstPromoted = previous[Math.min(3, previous.length - 2)].id;
        const secondPromoted = previous[Math.min(5, previous.length - 1)].id;
        const topScore = previous[0].score;
        next = previous
          .map((row) => {
            if (row.id === firstPromoted)
              return { ...row, score: topScore + bump * 2 };
            if (row.id === secondPromoted)
              return { ...row, score: topScore + bump };
            return row;
          })
          .sort((a, b) => b.score - a.score);
        next = next.map((row) => {
          const start =
            next.findIndex((other) => other.score === row.score) + 1;
          const end =
            start +
            next.filter((other) => other.score === row.score).length -
            1;
          return {
            ...row,
            place: start === end ? String(start) : start + ".–" + end + ".",
          };
        });
      } else if (
        (event.detail === "reorder" ||
          event.detail === "multiple" ||
          event.detail === "publication") &&
        previous.length >= 2
      ) {
        const [first, second, ...rest] = previous;
        next = [
          {
            ...second,
            place: "1",
            score: Math.max(first.score, second.score) + bump,
          },
          { ...first, place: "2" },
          ...rest,
        ];
      } else if (event.detail === "scores") {
        next = previous.map((row) => ({ ...row, score: row.score + bump }));
      }
      queue.current.push(next);
      playNext();
    }

    window.addEventListener("standing-preview", preview);
    return () => window.removeEventListener("standing-preview", preview);
  }, [kind, playNext]);

  useLayoutEffect(() => {
    if (!frame.motion || !body.current) return;
    const { positions, scores } = frame.motion;
    const rowsById = new Map(frame.rows.map((row) => [row.id, row]));
    const movements = Array.from(body.current.rows).flatMap((element) => {
      const id = element.dataset.schoolId;
      const row = id ? rowsById.get(id) : undefined;
      if (!id || !row) return [];
      const before = positions.get(id);
      const offset =
        before === undefined ? 0 : before - element.getBoundingClientRect().top;
      return [{ element, row, offset, oldScore: scores.get(id) }];
    });
    const animations: Animation[] = [];
    const counters: Array<{ node: HTMLElement; from: number; to: number }> = [];
    for (const { element, row, offset, oldScore } of movements) {
      if (Math.abs(offset) > 0.5) {
        animations.push(
          element.animate(
            [
              { transform: "translateY(" + offset + "px) scale(1)", offset: 0 },
              {
                transform:
                  "translateY(" +
                  offset * 0.8 +
                  "px) scale(" +
                  (offset > 0 ? 1.012 : 1) +
                  ")",
                offset: 0.23,
              },
              { transform: "translateY(0) scale(1)", offset: 1 },
            ],
            { duration: movementMs, easing: "cubic-bezier(0.35, 0, 0.25, 1)" },
          ),
        );
      }
      const node = element.querySelector<HTMLElement>("[data-standing-score]");
      if (node && oldScore !== undefined && oldScore !== row.score) {
        node.textContent = format.format(oldScore);
        counters.push({ node, from: oldScore, to: row.score });
      }
    }

    let request = 0;
    let lastUpdate = -Infinity;
    const start = performance.now();
    function count(now: number) {
      const progress = Math.min(1, (now - start) / movementMs);
      if (now - lastUpdate >= 50 || progress === 1) {
        const eased = progress * progress * (3 - 2 * progress);
        for (const { node, from, to } of counters) {
          const value = from + (to - from) * eased;
          node.textContent = format.format(
            kind === "performance" && progress < 1 ? Math.round(value) : value,
          );
        }
        lastUpdate = now;
      }
      if (progress < 1) request = requestAnimationFrame(count);
    }
    if (counters.length) request = requestAnimationFrame(count);
    return () => {
      cancelAnimationFrame(request);
      for (const animation of animations) animation.cancel();
      for (const { node, to } of counters) node.textContent = format.format(to);
    };
  }, [frame, format, kind]);

  return (
    <tbody ref={body}>
      {frame.rows.map((row) => {
        const change = highlights.get(row.id);
        const marker = markers.get(row.id);
        const position = rank(row);
        return (
          <tr
            key={row.id}
            data-school-id={row.id}
            data-standing-movement={
              change ? (change > 0 ? "up" : "down") : undefined
            }
          >
            <td>
              <span className="event-standing-place">
                {position >= 1 && position <= 3 ? (
                  <span className="event-podium-place" data-place={position}>
                    {row.place}
                  </span>
                ) : (
                  row.place
                )}
                {marker ? (
                  <span
                    className="event-standing-movement"
                    data-direction={marker > 0 ? "up" : "down"}
                    aria-label={
                      (marker > 0 ? "Tõusis " : "Langes ") +
                      Math.abs(marker) +
                      " kohta"
                    }
                  >
                    {marker > 0 ? "▲" : "▼"}
                    {Math.abs(marker)}
                  </span>
                ) : null}
              </span>
            </td>
            <th scope="row">{row.name}</th>
            <td className="event-overview-standings-score">
              <span data-standing-score>{format.format(row.score)}</span>
            </td>
            {row.counts?.map((count, index) => (
              <td key={index}>{points.format(count)}</td>
            ))}
          </tr>
        );
      })}
    </tbody>
  );
}
