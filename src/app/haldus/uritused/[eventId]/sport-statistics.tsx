"use client";

import { AppSelect } from "@/components/app-select";
import { useState } from "react";
import {
  resultStatusLabels,
  visibleResultStatus,
  type VisibleResultStatus,
} from "@/domain/result-workflow-status";

type SportStatistic = {
  id: string;
  name: string;
  displayOrder: number;
  participantCount: number;
  resultLifecycle: "empty" | "editing" | "locked" | "final";
  publicationState: "hidden" | "preliminary" | "final";
};

const statusOptions: { value: VisibleResultStatus; label: string }[] = [
  { value: "final", label: resultStatusLabels.final },
  { value: "preliminary", label: resultStatusLabels.preliminary },
  { value: "in-progress", label: resultStatusLabels["in-progress"] },
  { value: "empty", label: resultStatusLabels.empty },
];

export function SportStatistics({ sports }: { sports: SportStatistic[] }) {
  const [statusFilter, setStatusFilter] = useState<VisibleResultStatus | "all">(
    "all",
  );
  const [sortOrder, setSortOrder] = useState<"order" | "participants-desc">(
    "order",
  );
  const visibleSports = sports
    .map((sport, index) => ({
      ...sport,
      index,
      status: visibleResultStatus(
        sport.resultLifecycle,
        sport.publicationState,
      ),
    }))
    .filter((sport) => statusFilter === "all" || sport.status === statusFilter);
  if (sortOrder === "participants-desc")
    visibleSports.sort(
      (first, second) =>
        second.participantCount - first.participantCount ||
        first.index - second.index,
    );

  return (
    <div className="event-sport-statistics">
      <h2>Spordialade statistika</h2>
      {sports.length ? (
        <>
          <div className="event-sport-statistics-controls">
            <label>
              <span>Olek</span>
              <AppSelect
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as VisibleResultStatus | "all",
                  )
                }
              >
                <option value="all">Kõik olekud</option>
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </AppSelect>
            </label>
            <label>
              <span>Järjestus</span>
              <AppSelect
                value={sortOrder}
                onChange={(event) =>
                  setSortOrder(event.target.value as typeof sortOrder)
                }
              >
                <option value="order">Spordialade järjekord</option>
                <option value="participants-desc">
                  Osalejaid: rohkem enne
                </option>
              </AppSelect>
            </label>
          </div>
          <p className="event-sport-statistics-summary" role="status">
            Näitan {visibleSports.length} / {sports.length} spordiala
          </p>
          {visibleSports.length ? (
            <div className="event-sport-statistics-list">
              {visibleSports.map((sport) => (
                <div className="event-sport-statistics-row" key={sport.id}>
                  <strong className="event-statistic-sport-name">
                    <span className="event-statistic-sport-number">
                      {String(sport.displayOrder).padStart(2, "0")}
                    </span>
                    <span>{sport.name}</span>
                  </strong>
                  <span
                    className={`event-sport-statistics-status is-${sport.status}`}
                  >
                    {resultStatusLabels[sport.status]}
                  </span>
                  <span className="event-sport-statistics-count">
                    <b>{sport.participantCount}</b>
                    <span>
                      {sport.participantCount === 1 ? " osaleja" : " osalejat"}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">Selle olekuga spordialasid ei ole.</p>
          )}
        </>
      ) : (
        <p className="empty-state">Spordialasid ei ole veel lisatud.</p>
      )}
    </div>
  );
}
