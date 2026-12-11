"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";

const EventBreadcrumbContext = createContext<{
  id: string;
  name: string;
} | null>(null);

export function EventBreadcrumbProvider({
  event,
  children,
}: {
  event: { id: string; name: string };
  children: ReactNode;
}) {
  return (
    <EventBreadcrumbContext.Provider value={event}>
      {children}
    </EventBreadcrumbContext.Provider>
  );
}

export function EventPageEyebrow({
  children,
  current,
  parent,
}: {
  children: ReactNode;
  current: string;
  parent?: { path: string; label: string };
}) {
  const event = useContext(EventBreadcrumbContext);
  if (!event) return <span className="eyebrow">{children}</span>;
  const eventPath = `/haldus/uritused/${event.id}`;

  return (
    <>
      <span className="eyebrow event-breadcrumb-fallback">{children}</span>
      <nav className="eyebrow event-breadcrumb" aria-label="Navigeerimisrada">
        <Link href={eventPath}>{event.name}</Link>
        {parent ? (
          <>
            <span aria-hidden="true">›</span>
            <Link href={`${eventPath}/${parent.path}`}>{parent.label}</Link>
          </>
        ) : null}
        <span aria-hidden="true">›</span>
        <span aria-current="page">{current}</span>
      </nav>
    </>
  );
}
