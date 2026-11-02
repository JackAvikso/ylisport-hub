"use client";

import { useRef, useState } from "react";
import type { AwardPublicationState } from "@/awards/service";
import { AppSelect } from "@/components/app-select";
import { useOptionalAwardReviewBoard } from "./award-review-board";
import { awardStatusLabels, type AwardStatus } from "./award-status";

type PrintItem = {
  id: string;
  label: string;
  state: AwardPublicationState;
  stateLabel?: string;
  awardStatus: AwardStatus;
};

const stateLabels: Record<AwardPublicationState, string> = {
  hidden: "Tulemus puudub",
  preliminary: "Esialgne",
  final: "Kinnitatud",
};

export function AwardPrintDialog({
  eventId,
  items,
  initiallySelected,
  initialSort,
}: {
  eventId: string;
  items: PrintItem[];
  initiallySelected: string[];
  initialSort: "order" | "updated";
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reviewBoard = useOptionalAwardReviewBoard();
  const [selected, setSelected] = useState(() => new Set(initiallySelected));
  const [statusFilter, setStatusFilter] = useState<"all" | AwardStatus>("all");
  const [sort, setSort] = useState<"order" | "updated" | "name">(initialSort);
  const [format, setFormat] = useState<"pdf" | "xlsx" | "docx">("pdf");
  const itemStatus = (item: PrintItem) =>
    reviewBoard?.statuses[item.id] ?? item.awardStatus;
  const visibleItems =
    statusFilter === "all"
      ? items
      : items.filter((item) => itemStatus(item) === statusFilter);
  const selectedItems = visibleItems.filter((item) => selected.has(item.id));
  const unfinishedCount = selectedItems.filter(
    (item) => itemStatus(item) === "working",
  ).length;

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function createFile() {
    if (!selectedItems.length) return;
    const url = new URL(
      `/api/events/${eventId}/awards/${format}`,
      window.location.origin,
    );
    url.searchParams.set(
      "items",
      selectedItems.map((item) => item.id).join(","),
    );
    url.searchParams.set("sort", sort);
    window.location.assign(url.toString());
  }

  return (
    <>
      <button
        className="secondary-button"
        onClick={() => dialogRef.current?.showModal()}
        type="button"
      >
        Prindi
      </button>
      <dialog className="award-print-dialog" ref={dialogRef}>
        <div className="award-print-heading">
          <div>
            <span className="eyebrow">AUTASUSTAMINE</span>
            <h2>Prindi või ekspordi</h2>
          </div>
          <button
            aria-label="Sulge aken"
            className="secondary-button"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Sulge
          </button>
        </div>

        <div className="award-print-controls">
          <label>
            Alade järjestus
            <AppSelect
              onChange={(event) =>
                setSort(event.target.value as "order" | "updated" | "name")
              }
              value={sort}
            >
              <option value="order">Ürituse järjekord</option>
              <option value="name">Tähestik</option>
              <option value="updated">Viimati muudetud</option>
            </AppSelect>
          </label>
          <label>
            Autasustamise olek
            <AppSelect
              onChange={(event) =>
                setStatusFilter(event.target.value as "all" | AwardStatus)
              }
              value={statusFilter}
            >
              <option value="all">Kõik olekud</option>
              <option value="working">Töös</option>
              <option value="ready">Valmis</option>
              <option value="awarded">Autasustatud</option>
            </AppSelect>
          </label>
        </div>

        <div className="award-print-list-heading">
          <strong>Vali alad ja arvestused</strong>
          <div>
            <button
              className="text-button"
              onClick={() =>
                setSelected(new Set(visibleItems.map((item) => item.id)))
              }
              type="button"
            >
              Vali kõik
            </button>
            <button
              className="text-button"
              onClick={() => setSelected(new Set())}
              type="button"
            >
              Tühjenda
            </button>
          </div>
        </div>
        <div className="award-print-items">
          {visibleItems.map((item) => (
            <label className="award-print-item" key={item.id}>
              <input
                checked={selected.has(item.id)}
                onChange={() => toggle(item.id)}
                type="checkbox"
              />
              <span className="award-print-item-name">{item.label}</span>
              <span className={`public-status ${item.state}`}>
                {item.stateLabel ?? stateLabels[item.state]}
              </span>
              <span className={`award-print-status is-${itemStatus(item)}`}>
                {awardStatusLabels[itemStatus(item)]}
              </span>
            </label>
          ))}
          {!visibleItems.length ? (
            <p className="empty-state">Selle olekuga alasid ei ole.</p>
          ) : null}
        </div>

        <fieldset className="award-print-formats">
          <legend>Vorming</legend>
          {(["pdf", "xlsx", "docx"] as const).map((value) => (
            <label key={value}>
              <input
                checked={format === value}
                onChange={() => setFormat(value)}
                type="radio"
                value={value}
              />
              {value === "pdf" ? "PDF" : value === "xlsx" ? "Excel" : "Word"}
            </label>
          ))}
        </fieldset>
        {unfinishedCount ? (
          <p className="award-print-warning" role="status">
            Valikus on {unfinishedCount} veel üle vaatamata ala või arvestust.
          </p>
        ) : null}
        <div className="award-print-actions">
          <span>{selectedItems.length} valitud</span>
          <button
            className="primary-button"
            disabled={!selectedItems.length}
            onClick={createFile}
            type="button"
          >
            Laadi fail alla
          </button>
        </div>
      </dialog>
    </>
  );
}
