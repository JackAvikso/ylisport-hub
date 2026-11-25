import { EventSchoolStandings } from "./event-school-standings";
import { EventStatisticsSummary } from "./event-statistics-summary";
import type { ComponentProps, ReactNode } from "react";

export function EventOverviewPanels({
  statistics,
  standings,
  children,
}: {
  statistics: ComponentProps<typeof EventStatisticsSummary>;
  standings: ComponentProps<typeof EventSchoolStandings>["summary"];
  children?: ReactNode;
}) {
  return (
    <section className="event-statistics" aria-label="Ürituse üldstatistika">
      <EventStatisticsSummary {...statistics} />
      <EventSchoolStandings summary={standings} />
      {children}
    </section>
  );
}
