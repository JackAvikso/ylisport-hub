"use client";

import { useEffect, useState } from "react";

export function EventOverviewLastChange({ at }: { at: number }) {
  const [now, setNow] = useState(0);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [at]);

  const elapsedSeconds = Math.max(0, Math.floor((now - at) / 1000));
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;

  return (
    <div className="event-overview-last-change">
      <span className="event-overview-last-change-label">Viimati uuenenud</span>
      <time
        dateTime={new Date(at).toISOString()}
        aria-label={`${minutes} minutit ja ${seconds} sekundit tagasi`}
      >
        <span className="event-overview-last-change-elapsed">
          <strong>{minutes}</strong> minutit <strong>{seconds}</strong> sekundit
        </span>
        <span className="event-overview-last-change-ago">tagasi</span>
      </time>
    </div>
  );
}
