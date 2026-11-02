"use client";

import { useEffect } from "react";

export function NumberInputWheelGuard() {
  useEffect(() => {
    function handleWheel(event: WheelEvent) {
      const target = event.target;
      if (
        target instanceof HTMLInputElement &&
        target.type === "number" &&
        document.activeElement === target
      ) {
        target.blur();
      }
    }

    document.addEventListener("wheel", handleWheel, { capture: true });
    return () => document.removeEventListener("wheel", handleWheel, true);
  }, []);

  return null;
}
