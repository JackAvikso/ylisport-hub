"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const refreshIntervalMs = 10_000;

export function DashboardAutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    let timer: number | undefined;

    function stop() {
      window.clearInterval(timer);
      timer = undefined;
    }

    function start() {
      if (timer === undefined) {
        timer = window.setInterval(() => router.refresh(), refreshIntervalMs);
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        router.refresh();
        start();
      } else {
        stop();
      }
    }

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stop();
    };
  }, [router]);

  return null;
}
