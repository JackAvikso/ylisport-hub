import { asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { requireCurrentUser } from "@/auth/session";
import { getDatabase } from "@/db/client";
import { events, eventUsers } from "@/db/schema";
import { ManagementSidebar } from "./management-sidebar";
import { UnsavedChangesGuard } from "./unsaved-changes-guard";

export default async function ManagementLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireCurrentUser();
  if (user.mustChangePassword) redirect("/parooli-vahetus");
  const db = getDatabase();
  const eventContexts = user.isSystemAdmin
    ? (
        await db
          .select({ id: events.id, name: events.name, status: events.status })
          .from(events)
          .orderBy(asc(events.name))
      ).map((event) => ({ ...event, role: "admin" as const }))
    : await db
        .select({
          id: events.id,
          name: events.name,
          status: events.status,
          role: eventUsers.role,
        })
        .from(eventUsers)
        .innerJoin(events, eq(events.id, eventUsers.eventId))
        .where(eq(eventUsers.userId, user.id))
        .orderBy(asc(events.name));

  return (
    <div className="management-shell">
      <UnsavedChangesGuard />
      <ManagementSidebar
        username={user.username}
        isSystemAdmin={user.isSystemAdmin}
        events={eventContexts}
      />
      <main className="management-content">{children}</main>
    </div>
  );
}
