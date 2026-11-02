"use client";

import { useEffect, useRef, useState } from "react";
import { autosaveCatalogRoomAction } from "./actions";

type Room = {
  id: string;
  roomNumber: string;
  floor: string | null;
  roomType: string;
  capacity: number;
  active: boolean;
  largeRoomNote: boolean;
};
export function CatalogRoomRow({ room }: { room: Room }) {
  const [values, setValues] = useState({
    active: room.active,
    largeRoomNote: room.largeRoomNote,
  });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [error, setError] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    if (status !== "saving") return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);
  async function save(field: "active" | "largeRoomNote", checked: boolean) {
    if (busy.current) return;
    busy.current = true;
    const previous = values;
    setValues({ ...values, [field]: checked });
    setStatus("saving");
    setError("");
    try {
      const result = await autosaveCatalogRoomAction(room.id, field, checked);
      if (result.error) throw new Error(result.error);
      setStatus("saved");
    } catch {
      setValues(previous);
      setStatus("error");
      setError("Salvestamine ebaõnnestus. Valik taastati; proovi uuesti.");
    } finally {
      busy.current = false;
    }
  }
  return (
    <div className="simple-table-row">
      <strong>{room.roomNumber}</strong>
      <span>{room.floor ?? "—"}</span>
      <span>{room.roomType}</span>
      <span>{room.capacity}</span>
      {(["largeRoomNote", "active"] as const).map((field) => (
        <label key={field} className="checkbox-label">
          <input
            type="checkbox"
            checked={values[field]}
            disabled={status === "saving"}
            aria-label={
              "Tuba " +
              room.roomNumber +
              (field === "active" ? ": kasutuses" : ": suurem tuba")
            }
            onChange={(event) => void save(field, event.target.checked)}
          />{" "}
          Jah
        </label>
      ))}
      <span
        role={status === "error" ? "alert" : "status"}
        className={status === "error" ? "form-error" : "form-hint"}
      >
        {status === "saving"
          ? "Salvestan…"
          : status === "saved"
            ? "Salvestatud"
            : error}
      </span>
    </div>
  );
}
