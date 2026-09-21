"use client";

import { useEffect, useState } from "react";
import { heartbeatSportLockAction } from "../actions";

export function LockHeartbeat({
  eventId,
  sportId,
}: {
  eventId: string;
  sportId: string;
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
    return () => window.clearInterval(timer);
  }, [eventId, sportId]);
  return expired ? (
    <p className="form-error" role="alert">
      Muutmislukk on aegunud. Salvestamata muudatused ei rakendu; ava ala uuesti
      muutmiseks.
    </p>
  ) : null;
}
