import Image from "next/image";
import type { ReactNode } from "react";

export function EventOverviewHeading({
  event,
  representative = false,
  aside,
}: {
  event: {
    name: string;
    logoPath: string | null;
    status: "draft" | "active" | "finished";
  };
  representative?: boolean;
  aside?: ReactNode;
}) {
  return (
    <header
      className={
        aside ? "page-header event-overview-heading-with-aside" : "page-header"
      }
    >
      <div className="event-overview-heading">
        {event.logoPath ? (
          <Image
            alt={`${event.name} logo`}
            className="event-overview-logo"
            height={96}
            src={event.logoPath}
            unoptimized
            width={96}
          />
        ) : null}
        <div>
          <span className="eyebrow">
            {representative ? "MINU KÕRGKOOL" : "ÜRITUS"}
          </span>
          <h1>{representative ? "Ülevaade" : event.name}</h1>
        </div>
      </div>
      {aside ??
        (!representative || event.status !== "active" ? (
          <span className={`state state-${event.status}`}>
            {event.status === "draft"
              ? "Ettevalmistamisel"
              : event.status === "active"
                ? "Aktiivne"
                : "Lõpetatud"}
          </span>
        ) : null)}
    </header>
  );
}
