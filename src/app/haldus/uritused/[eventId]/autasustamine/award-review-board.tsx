"use client";

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { awardStatusLabels, type AwardStatus } from "./award-status";

const ReviewContext = createContext<{
  canManage: boolean;
  statuses: Record<string, AwardStatus>;
  setStatus: (key: string, status: AwardStatus) => void;
} | null>(null);

function AwardStatusSection({
  status,
  cards,
}: {
  status: AwardStatus;
  cards: ReactNode[];
}) {
  const [open, setOpen] = useState(status === "working");

  return (
    <details
      className="awards-completed"
      onToggle={(event) => setOpen(event.currentTarget.open)}
      open={open}
    >
      <summary>
        {awardStatusLabels[status]} ({cards.length})
      </summary>
      <div className="awards-review-list">
        {cards.length ? (
          cards
        ) : (
          <p className="empty-state">Selles jaotises alasid ei ole.</p>
        )}
      </div>
    </details>
  );
}

export function useAwardReviewBoard() {
  const context = useContext(ReviewContext);
  if (!context) throw new Error("Autasustamise loend puudub.");
  return context;
}

export function useOptionalAwardReviewBoard() {
  return useContext(ReviewContext);
}

export function AwardReviewBoard({
  canManage = false,
  initialStatuses,
  before,
  children,
}: {
  canManage?: boolean;
  initialStatuses: Record<string, AwardStatus>;
  before?: ReactNode;
  children: ReactNode;
}) {
  const [statuses, setStatuses] = useState(initialStatuses);
  const cards = Children.toArray(children).filter(
    (child): child is ReactElement<{ reviewKey: string }> =>
      isValidElement<{ reviewKey: string }>(child) &&
      typeof child.props.reviewKey === "string",
  );
  function setStatus(key: string, status: AwardStatus) {
    setStatuses((current) => ({ ...current, [key]: status }));
  }

  return (
    <ReviewContext.Provider value={{ statuses, setStatus, canManage }}>
      {before}
      {(["working", "ready", "awarded"] as const).map((status) => {
        const grouped = cards.filter(
          (card) => (statuses[card.props.reviewKey] ?? "working") === status,
        );
        return (
          <AwardStatusSection cards={grouped} key={status} status={status} />
        );
      })}
    </ReviewContext.Provider>
  );
}
