import { and, eq } from "drizzle-orm";
import Image from "next/image";
import { EventBreadcrumbProvider } from "./event-breadcrumb";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  institutions,
  representativeAssignments,
  schoolCatalog,
} from "@/db/schema";

export default async function EventLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ eventId: string }>;
}>) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  const [event] = await getDatabase()
    .select({
      name: events.name,
      logoPath: events.logoPath,
      themeColor: events.themeColor,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) notFound();
  const [representativeSchool] =
    access.role === "representative"
      ? await getDatabase()
          .select({
            name: institutions.name,
            shortName: institutions.shortName,
            logoPath: schoolCatalog.logoPath,
          })
          .from(representativeAssignments)
          .innerJoin(
            institutions,
            eq(institutions.id, representativeAssignments.institutionId),
          )
          .leftJoin(schoolCatalog, eq(schoolCatalog.id, institutions.schoolId))
          .where(
            and(
              eq(representativeAssignments.eventId, eventId),
              eq(representativeAssignments.userId, access.user.id),
            ),
          )
          .limit(1)
      : [undefined];
  return (
    <div className="event-theme" data-theme={event.themeColor}>
      {access.role === "director" && (
        <p className="form-note">Direktori vaade · ainult vaatamine</p>
      )}
      {access.role === "representative" ? (
        <div className="representative-portal">
          <div className="representative-portal-stripe" aria-hidden="true" />
          <header className="representative-portal-hero">
            <div className="representative-portal-hero-inner">
              {event.logoPath ? (
                <Image
                  alt={`${event.name} logo`}
                  height={128}
                  src={event.logoPath}
                  unoptimized
                  width={128}
                />
              ) : null}
              <div>
                <span>YLISPORT HUB · ESINDAJA VAADE</span>
                <strong>{event.name}</strong>
              </div>
              {representativeSchool?.logoPath ? (
                <Image
                  alt={representativeSchool.name + " logo"}
                  className="representative-portal-school-logo"
                  height={88}
                  src={representativeSchool.logoPath}
                  unoptimized
                  width={172}
                />
              ) : representativeSchool ? (
                <strong className="representative-results-school-name">
                  {representativeSchool.shortName}
                </strong>
              ) : null}
            </div>
          </header>
          <div className="representative-portal-stripe" aria-hidden="true" />
          <div className="representative-portal-body">{children}</div>
        </div>
      ) : (
        <EventBreadcrumbProvider event={{ id: eventId, name: event.name }}>
          {children}
        </EventBreadcrumbProvider>
      )}
    </div>
  );
}
