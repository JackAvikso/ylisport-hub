"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export type RepresentativeDeadlineRow = {
  href: string;
  title: string;
  className?: string;
  progress?: { label: string; complete: boolean };
  deadline?: { cutoff: number; dateTime: string; label: string };
};

function DeadlineList({
  id,
  title,
  rows,
  empty,
  showEyebrow,
}: {
  id: string;
  title: string;
  rows: RepresentativeDeadlineRow[];
  empty: string;
  showEyebrow?: boolean;
}) {
  return (
    <section className="representative-deadlines" aria-labelledby={id}>
      <div className="representative-deadlines-heading">
        {showEyebrow ? <span className="eyebrow">REGISTREERIMINE</span> : null}
        <h2 id={id}>{title}</h2>
      </div>
      {rows.length ? (
        <ol className="representative-deadlines-list">
          {rows.map(({ href, title, className, progress, deadline }) => (
            <li key={href} className={className}>
              <Link href={href}>
                <strong>{title}</strong>
                {progress ? (
                  <span
                    className={`representative-deadline-count ${progress.complete ? "is-complete" : "is-partial"}`}
                  >
                    {progress.label}
                  </span>
                ) : (
                  <span>Valimata</span>
                )}
                {deadline ? (
                  <span>
                    <time dateTime={deadline.dateTime}>{deadline.label}</time>
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty-state">{empty}</p>
      )}
    </section>
  );
}

export function RepresentativeDeadlines({
  rows,
  initialNow,
}: {
  rows: RepresentativeDeadlineRow[];
  initialNow: number;
}) {
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    updateTime();
    const timer = window.setInterval(updateTime, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const passed = rows.filter(
    (row) => row.deadline && row.deadline.cutoff <= now,
  );
  const upcoming = rows.filter(
    (row) => !row.deadline || row.deadline.cutoff > now,
  );

  return (
    <>
      <DeadlineList
        id="representative-deadlines-title"
        title="Saabuvad tähtajad"
        rows={upcoming}
        empty="Tähtaja ootel tegevusi ei ole."
        showEyebrow
      />
      <DeadlineList
        id="representative-past-deadlines-title"
        title="Möödunud tähtajad"
        rows={passed}
        empty="Möödunud tähtaegu ei ole."
      />
    </>
  );
}
