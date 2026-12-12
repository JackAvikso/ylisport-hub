/* eslint-disable react-hooks/immutability -- The belt updates DOM dataset and styles through refs inside layout effects. */
"use client";

import {
  useDashboardAnimationMode,
  useDashboardAnimationPending,
} from "./dashboard-conductor";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { dashboardEase } from "./dashboard-motion";

const timings = {
  full: { movement: 1500, interval: 3000 },
  short: { movement: 1000, interval: 1500 },
  rapid: { movement: 600, interval: 800 },
} as const;

type Publication = { id: string; sportId: string };

export function usePublicationBelt<T extends Publication>(
  incoming: T[],
  viewport: RefObject<HTMLDivElement | null>,
) {
  const mode = useDashboardAnimationMode();
  const track = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(incoming);
  const visible = useRef(incoming);
  const source = useRef(incoming);
  const signature = JSON.stringify(incoming);
  const seen = useRef(signature);
  const queue = useRef<T[]>([]);
  const active = useRef<string | null>(null);
  const paused = useRef<ReturnType<typeof setTimeout> | null>(null);
  const newLabel = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restore = useRef<(() => void) | null>(null);

  useDashboardAnimationPending(
    (selector) =>
      Boolean(track.current?.closest(selector)) &&
      (active.current !== null || queue.current.length > 0),
  );

  function display(next: T[]) {
    visible.current = next;
    setRows(next);
  }

  function play() {
    if (paused.current !== null || active.current) return;
    const next = queue.current.shift();
    if (!next) return;
    const windowElement = viewport.current;
    const height = windowElement?.getBoundingClientRect().height ?? 0;
    if (windowElement && height > 0) {
      windowElement.dataset.beltMoving = "true";
      for (const property of ["height", "min-height", "max-height"] as const) {
        windowElement.style.setProperty(property, height + "px");
      }
    }
    active.current = next.id;
    display([next, ...visible.current.filter(({ id }) => id !== next.id)]);
  }

  useLayoutEffect(() => {
    if (signature === seen.current) return;
    seen.current = signature;
    const known = new Set(source.current.map(({ id }) => id));
    source.current = incoming;
    const published = new Set(incoming.map(({ sportId }) => sportId));
    const byId = new Map(incoming.map((item) => [item.id, item]));
    queue.current = queue.current.filter(({ sportId }) =>
      published.has(sportId),
    );
    queue.current.push(
      ...incoming.filter(({ id }) => !known.has(id)).reverse(),
    );

    if (!active.current) {
      // Retain a previous revision on the belt if the same sport is still published.
      const current = visible.current
        .filter(({ sportId }) => published.has(sportId))
        .map((item) => byId.get(item.id) ?? item);
      display(current);
      play();
    }
    // The fingerprint excludes object identity changes on background refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  useLayoutEffect(() => {
    const belt = track.current;
    const windowElement = viewport.current;
    const id = active.current;
    const first = belt?.firstElementChild;
    if (
      !belt ||
      !windowElement ||
      !id ||
      !(first instanceof HTMLElement) ||
      first.dataset.publicationId !== id ||
      restore.current
    )
      return;

    const start = performance.now();
    const { movement: movementMs, interval: intervalMs } = timings[mode];
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const parent = windowElement.parentElement;
    const windowHeight = windowElement.getBoundingClientRect().height;
    // The next sibling starts exactly one new block and one grid gap down.
    const distance = belt.children[1]
      ? belt.children[1].getBoundingClientRect().top -
        first.getBoundingClientRect().top
      : first.getBoundingClientRect().height;
    const animations: Animation[] = [];
    let cancelled = false;

    if (newLabel.current !== null) clearTimeout(newLabel.current);
    first.dataset.dashboardMotionFrame = "new";
    newLabel.current = setTimeout(() => {
      delete first.dataset.dashboardMotionFrame;
      newLabel.current = null;
    }, 2700);

    function cleanup() {
      cancelled = true;
      for (const animation of animations) animation.cancel();
      delete windowElement!.dataset.beltMoving;
      for (const property of ["height", "min-height", "max-height"] as const) {
        windowElement!.style.removeProperty(property);
      }
    }

    function finish() {
      if (cancelled) return;
      const current = source.current;
      const published = new Set(current.map(({ sportId }) => sportId));
      const byId = new Map(current.map((item) => [item.id, item]));
      const edge = windowElement!.getBoundingClientRect().bottom;
      // The transform has reached zero; keep every block that is still even partially visible.
      const seenIds = new Set(
        Array.from(belt!.children).flatMap((element) =>
          element instanceof HTMLElement &&
          element.getBoundingClientRect().top < edge - 0.5
            ? [element.dataset.publicationId]
            : [],
        ),
      );
      const kept = visible.current.filter(
        (item) => published.has(item.sportId) && seenIds.has(item.id),
      );
      cleanup();
      restore.current = null;
      active.current = null;
      display(kept.map((item) => byId.get(item.id) ?? item));
      paused.current = setTimeout(
        () => {
          paused.current = null;
          play();
        },
        Math.max(0, intervalMs - (performance.now() - start)),
      );
    }

    if (reduceMotion || windowHeight <= 0 || !parent) {
      // No slide or award stagger in the reduced-motion mode.
      finish();
      return;
    }
    restore.current = cleanup;
    const slide = belt.animate(
      [
        { transform: "translateY(-" + distance + "px)" },
        { transform: "translateY(0)" },
      ],
      { duration: movementMs, easing: dashboardEase, fill: "both" },
    );
    animations.push(slide);
    for (const [group, list] of [...first.querySelectorAll("ol")].entries()) {
      for (const [index, place] of [...list.children].reverse().entries()) {
        animations.push(
          place.animate([{ opacity: 0 }, { opacity: 1 }], {
            delay: 400 + group * 600 + index * 190,
            duration: 450,
            fill: "backwards",
            easing: dashboardEase,
          }),
        );
      }
    }
    void slide.finished.then(
      () => {
        if (cancelled) return;
        // Let the award fades finish independently of the belt translation.
        for (const animation of animations.splice(1)) {
          void animation.finished.then(
            () => animation.cancel(),
            () => {},
          );
        }
        finish();
      },
      () => {},
    );
    // Starting another belt step is driven by the queue, not by viewport measurements.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, viewport, mode]);

  useLayoutEffect(
    () => () => {
      restore.current?.();
      restore.current = null;
      if (newLabel.current !== null) clearTimeout(newLabel.current);
      if (paused.current !== null) clearTimeout(paused.current);
    },
    [],
  );

  return { rows, track };
}
