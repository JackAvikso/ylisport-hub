"use client";

import { useDashboardAnimationPending } from "./dashboard-conductor";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export const dashboardEase = "cubic-bezier(0.35, 0, 0.25, 1)";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function DashboardNumber({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number | null;
  decimals?: number;
  suffix?: string;
}) {
  const format = (number: number) =>
    new Intl.NumberFormat("et-EE", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(number);
  const target = value === null ? "—" : format(value) + suffix;
  const old = useRef(value);
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = node.current;
    const previous = old.current;
    old.current = value;
    if (!element || previous === value) return;
    element.textContent = target;
    const pulse = element.animate([{ color: "#f7fff9" }, {}], {
      duration: 2000,
      easing: dashboardEase,
    });
    let request = 0;
    if (!reduced() && previous !== null && value !== null) {
      const start = performance.now();
      const formatter = new Intl.NumberFormat("et-EE", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      const tick = (now: number) => {
        const part = Math.min(1, (now - start) / 1350);
        element.textContent =
          formatter.format(
            previous + (value - previous) * (1 - (1 - part) ** 3),
          ) + suffix;
        if (part < 1) request = requestAnimationFrame(tick);
      };
      element.textContent = formatter.format(previous) + suffix;
      request = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(request);
      pulse.cancel();
      element.textContent = target;
    };
    // The formatting options are fixed for the lifetime of a mounted counter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <span className="dashboard-number">
      <span className="dashboard-number-width" aria-hidden="true">
        {target}
      </span>
      <span className="dashboard-number-value" ref={node}>
        {target}
      </span>
    </span>
  );
}

type MotionItem = { id: string; rank?: string };

export function useDashboardList<T extends MotionItem>(
  incoming: T[],
  mode: "ranking",
  ranks?: Record<string, number>,
) {
  const [rows, setRows] = useState(incoming);
  const container = useRef<HTMLElement | null>(null);
  const previous = useRef(incoming);
  const previousRanks = useRef(ranks);
  const comparisonRanks = useRef(ranks);
  const signature = JSON.stringify(incoming);
  const seen = useRef(signature);
  const before = useRef<Map<
    string,
    {
      top: number;
      index: number;
      rank?: string;
      signature: string;
    }
  > | null>(null);
  const pending = useRef<T[] | null>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exits = useRef<Animation[]>([]);
  useDashboardAnimationPending(
    (selector) =>
      Boolean(container.current?.closest(selector)) &&
      (exitTimer.current !== null || before.current !== null),
  );
  const children = () =>
    Array.from(
      container.current?.querySelectorAll<HTMLElement>(
        ":scope > [data-dashboard-motion-id]",
      ) ?? [],
    );
  const bind = (element: HTMLElement | null) => {
    container.current = element;
  };

  useEffect(() => {
    const oldRanks = previousRanks.current;
    previousRanks.current = ranks;
    if (seen.current === signature) return;
    comparisonRanks.current = oldRanks;
    seen.current = signature;
    const priorOrder = new Map(
      previous.current.map(({ id }, index) => [id, index]),
    );
    pending.current =
      mode === "ranking" && incoming.every(({ rank }) => rank)
        ? [...incoming].sort((a, b) => {
            const difference =
              Number.parseInt(a.rank!, 10) - Number.parseInt(b.rank!, 10);
            return (
              difference ||
              (priorOrder.get(a.id) ?? Infinity) -
                (priorOrder.get(b.id) ?? Infinity)
            );
          })
        : incoming;
    if (exitTimer.current !== null) return;
    const later = () => {
      const desired = pending.current;
      if (!desired) return;
      pending.current = null;
      if (JSON.stringify(desired) === JSON.stringify(previous.current)) return;
      const nodes = children();
      before.current = new Map(
        nodes.map((node, index) => [
          node.dataset.dashboardMotionId!,
          {
            top: node.getBoundingClientRect().top,
            index,
            rank: previous.current[index]?.rank,
            signature: JSON.stringify(previous.current[index]),
          },
        ]),
      );
      const ids = new Set(desired.map(({ id }) => id));
      const leaving = nodes.filter(
        (node) => !ids.has(node.dataset.dashboardMotionId!),
      );
      const commit = () => {
        exitTimer.current = null;
        for (const animation of exits.current) animation.cancel();
        exits.current = [];
        previous.current = desired;
        setRows(desired);
        if (pending.current) later();
      };
      if (leaving.length && !reduced()) {
        exits.current = leaving.map((node) =>
          node.animate(
            [{ opacity: 1 }, { opacity: 0, transform: "translateY(12px)" }],
            { duration: 400, fill: "forwards", easing: dashboardEase },
          ),
        );
        exitTimer.current = setTimeout(commit, 400);
      } else commit();
    };
    later();
    // The serialized rows are the comparison key for server refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, ranks]);

  useEffect(
    () => () => {
      if (exitTimer.current !== null) clearTimeout(exitTimer.current);
      for (const animation of exits.current) animation.cancel();
    },
    [],
  );

  useLayoutEffect(() => {
    const prior = before.current;
    if (!prior) return;
    before.current = null;
    const animations: Animation[] = [];
    const marks: HTMLElement[] = [];
    const noMotion = reduced();
    const offsets = children().map((node, index) => {
      const current = rows[index];
      const old = prior.get(node.dataset.dashboardMotionId!);
      return {
        node,
        index,
        current,
        old,
        offset: old ? old.top - node.getBoundingClientRect().top : 0,
      };
    });
    for (const { node, index, current, old, offset } of offsets) {
      const entered = !old;
      const arrow = node.querySelector<HTMLElement>("[data-leader-arrow]");
      if (arrow) {
        arrow.textContent = "";
        arrow.removeAttribute("aria-label");
        arrow.removeAttribute("role");
        delete arrow.dataset.direction;
      }
      const rankDelta =
        old?.rank && current?.rank
          ? Number.parseInt(old.rank, 10) - Number.parseInt(current.rank, 10)
          : old
            ? old.index - index
            : current?.rank &&
                comparisonRanks.current?.[current.id] !== undefined
              ? comparisonRanks.current[current.id] -
                Number.parseInt(current.rank, 10)
              : 0;
      const sameRank =
        mode === "ranking" && old?.rank !== undefined && rankDelta === 0;
      const changed = old && old.signature !== JSON.stringify(current);
      if (entered || rankDelta || changed) {
        node.dataset.dashboardMotionFrame = entered
          ? "new"
          : rankDelta > 0
            ? "up"
            : rankDelta < 0
              ? "down"
              : "score";
        if (
          arrow &&
          entered &&
          current &&
          comparisonRanks.current?.[current.id] === undefined
        ) {
          arrow.textContent = "▲";
          arrow.dataset.direction = "up";
          arrow.setAttribute("role", "img");
          arrow.setAttribute("aria-label", "Jõudis esikolmikusse");
        } else if (arrow && rankDelta && current?.rank) {
          const up = rankDelta > 0;
          arrow.textContent = (up ? "▲" : "▼") + Math.abs(rankDelta);
          arrow.dataset.direction = up ? "up" : "down";
          arrow.setAttribute("role", "img");
          arrow.setAttribute(
            "aria-label",
            (up ? "Tõusis " : "Langes ") + Math.abs(rankDelta) + " kohta",
          );
        }
        marks.push(node);
      }
      if (!noMotion && (entered || (!sameRank && Math.abs(offset) > 0.5))) {
        animations.push(
          node.animate(
            [
              {
                transform: entered
                  ? "translateY(-16px) scale(1.015)"
                  : "translateY(" + offset + "px)",
                opacity: entered ? 0 : 1,
              },
              { transform: "translateY(0)", opacity: 1 },
            ],
            {
              duration: entered ? 1500 : 2300,
              easing: dashboardEase,
            },
          ),
        );
      }
    }
    const clear = () => {
      for (const node of marks) {
        delete node.dataset.dashboardMotionFrame;
      }
    };
    const timer = setTimeout(clear, 2700);
    return () => {
      clearTimeout(timer);
      clear();
      for (const animation of animations) animation.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, mode]);
  return { rows, bind };
}
