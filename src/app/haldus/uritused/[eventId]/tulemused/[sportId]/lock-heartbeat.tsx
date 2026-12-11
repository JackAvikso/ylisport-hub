"use client";

import { useEffect, useState } from "react";
import { heartbeatSportLockAction } from "../actions";

export function LockHeartbeat({
  eventId,
  sportId,
  acquiredAt,
}: {
  eventId: string;
  sportId: string;
  acquiredAt: string;
}) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        if (!(await heartbeatSportLockAction(eventId, sportId)))
          setExpired(true);
      } catch {
        setExpired(true);
      }
    }, 45_000);
    const editorPath = window.location.pathname;
    let sent = false;
    const stopEntry = () => {
      if (sent) return;
      sent = true;
      void fetch(`${editorPath.replace(/\/$/, "")}/peata-sisestamine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acquiredAt }),
        keepalive: true,
      }).catch(() => {
        // If the request cannot reach the server, the lock expires on its own.
      });
    };
    window.addEventListener("pagehide", stopEntry);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", stopEntry);
      // React may also tear down the effect while staying on the same page.
      window.setTimeout(() => {
        if (window.location.pathname !== editorPath) stopEntry();
      }, 0);
    };
  }, [acquiredAt, eventId, sportId]);
  return expired ? (
    <p className="form-error" role="alert">
      Muutmislukk on aegunud. Salvestamata muudatused ei rakendu; vali „Jätka
      sisestamist“ muutmiseks.
    </p>
  ) : null;
}
