"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const refreshIntervalMs = 4_000;

export function DashboardAutoRefresh({
  slug,
  publicationRevision,
}: {
  slug?: string;
  publicationRevision?: string;
}) {
  const router = useRouter();
  const etag = useRef<string | null>(null);
  const refreshing = useRef(false);

  useEffect(() => {
    if (publicationRevision === undefined || !slug) return;
    refreshing.current = false;
  }, [publicationRevision, slug]);

  useEffect(() => {
    let timer: number | undefined;
    let active = false;

    async function checkRevision() {
      if (!active || refreshing.current) return;
      try {
        const headers = new Headers();
        if (etag.current) headers.set("If-None-Match", etag.current);
        const response = await fetch(
          `/api/public/${encodeURIComponent(slug!)}/dashboard-revision`,
          { cache: "no-store", headers },
        );
        if (response.status === 304) return;
        if (!response.ok) return;
        const nextEtag = response.headers.get("ETag");
        const { revision } = (await response.json()) as { revision: string };
        const changed = publicationRevision !== revision;
        etag.current = nextEtag;
        if (changed) {
          refreshing.current = true;
          router.refresh();
          window.setTimeout(() => {
            refreshing.current = false;
          }, 12_000);
        }
      } catch {
        // A temporary polling failure is retried on the next interval.
      }
    }

    function stop() {
      active = false;
      window.clearInterval(timer);
      timer = undefined;
    }

    function start() {
      if (timer === undefined) {
        active = true;
        if (publicationRevision !== undefined && slug) {
          void checkRevision();
          timer = window.setInterval(
            () => void checkRevision(),
            refreshIntervalMs,
          );
        } else {
          timer = window.setInterval(() => router.refresh(), 10_000);
        }
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        start();
        if (publicationRevision === undefined || !slug) router.refresh();
      } else {
        stop();
      }
    }

    if (publicationRevision === undefined || !slug) {
      if (document.visibilityState === "visible") start();
    } else if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stop();
    };
  }, [router, slug, publicationRevision]);

  return null;
}
