import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  eventUsers,
  resultErrorReports,
  sports,
  systemIssueArchives,
} from "@/db/schema";
import { loadSystemIssues } from "@/issues/system-issues";
import { NumberInputWheelGuard } from "@/components/number-input-wheel-guard";
import { ManagementSidebar } from "./management-sidebar";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";
import "./staff-workflows.css";
import "./management-dark.css";

export default async function ManagementLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireCurrentUser();
  if (user.mustChangePassword) redirect("/parooli-vahetus");
  const db = getDatabase();
  const eventContexts = user.isSystemAdmin
    ? (
        await db
          .select({
            id: events.id,
            name: events.name,
            status: events.status,
            publicSlug: events.publicSlug,
            allowValuableParticipant: events.allowValuableParticipant,
            lodgingEnabled: events.lodgingEnabled,
            representativeBillingEnabled: events.representativeBillingEnabled,
          })
          .from(events)
          .orderBy(asc(events.name))
      ).map((event) => ({ ...event, role: "admin" as const }))
    : await db
        .select({
          id: events.id,
          name: events.name,
          status: events.status,
          publicSlug: events.publicSlug,
          allowValuableParticipant: events.allowValuableParticipant,
          lodgingEnabled: events.lodgingEnabled,
          representativeBillingEnabled: events.representativeBillingEnabled,
          role: eventUsers.role,
        })
        .from(eventUsers)
        .innerJoin(events, eq(events.id, eventUsers.eventId))
        .where(eq(eventUsers.userId, user.id))
        .orderBy(asc(events.name));
  const reportCounts = eventContexts.length
    ? await db
        .select({
          eventId: resultErrorReports.eventId,
          count: sql<number>`count(*)::int`,
        })
        .from(resultErrorReports)
        .where(
          and(
            inArray(
              resultErrorReports.eventId,
              eventContexts.map((event) => event.id),
            ),
            isNull(resultErrorReports.resolvedAt),
          ),
        )
        .groupBy(resultErrorReports.eventId)
    : [];
  const openReportCounts: Record<string, number> = Object.fromEntries(
    reportCounts.map((row) => [row.eventId, row.count]),
  );
  const representativeEventIds = eventContexts
    .filter((event) => event.role === "representative")
    .map((event) => event.id);
  const representativeSports = representativeEventIds.length
    ? await db
        .select({
          eventId: sports.eventId,
          id: sports.id,
          name: sports.name,
        })
        .from(sports)
        .where(inArray(sports.eventId, representativeEventIds))
        .orderBy(asc(sports.displayOrder))
    : [];
  const reportableSportsByEvent: Record<
    string,
    Array<{ id: string; name: string }>
  > = {};
  for (const sport of representativeSports) {
    (reportableSportsByEvent[sport.eventId] ??= []).push({
      id: sport.id,
      name: sport.name,
    });
  }
  const staffEventIds = eventContexts
    .filter(
      (event) => event.role !== "representative" && event.role !== "awarder",
    )
    .map((event) => event.id);
  if (staffEventIds.length) {
    const [systemIssues, archived] = await Promise.all([
      loadSystemIssues(staffEventIds),
      db
        .select({ issueKey: systemIssueArchives.issueKey })
        .from(systemIssueArchives)
        .where(inArray(systemIssueArchives.eventId, staffEventIds)),
    ]);
    const archivedKeys = new Set(archived.map((row) => row.issueKey));
    for (const issue of systemIssues) {
      if (!issue.sourceResolvedAt && !archivedKeys.has(issue.key)) {
        openReportCounts[issue.eventId] =
          (openReportCounts[issue.eventId] ?? 0) + 1;
      }
    }
  }

  return (
    <div className="management-shell" data-appearance={user.appearance}>
      <NumberInputWheelGuard />
      <UnsavedChangesGuard />
      <ManagementSidebar
        username={user.username}
        appearance={user.appearance}
        isSystemAdmin={user.isSystemAdmin}
        events={eventContexts}
        openReportCounts={openReportCounts}
        reportableSportsByEvent={reportableSportsByEvent}
      />
      <main className="management-content">{children}</main>
    </div>
  );
}
