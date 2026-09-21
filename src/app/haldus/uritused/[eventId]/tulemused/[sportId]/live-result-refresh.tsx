"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function LiveResultRefresh({
  eventId,
  sportId,
}: {
  eventId: string;
  sportId: string;
}) {
  const router = useRouter();
  useEffect(() => {
    let fallback: ReturnType<typeof setInterval> | undefined;
    const source = new EventSource(
      `/api/events/${eventId}/sports/${sportId}/stream`,
    );
    source.addEventListener("refresh", () => router.refresh());
    source.onerror = () => {
      source.close();
      if (!fallback) fallback = setInterval(() => router.refresh(), 10_000);
    };
    return () => {
      source.close();
      if (fallback) clearInterval(fallback);
    };
  }, [eventId, router, sportId]);
  return null;
}
