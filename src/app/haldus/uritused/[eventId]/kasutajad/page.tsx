import { and, asc, eq } from "drizzle-orm";
import { requireEventAdminView } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  eventUsers,
  institutions,
  lodgingRepresentativeAssignments,
  lodgingSchools,
  representativeAssignments,
  users,
} from "@/db/schema";
import { isEventLodgingEnabled } from "@/lodging/service";
import { AssignUserForm } from "./assign-user-form";
import { RemoveEventUserForm } from "./remove-event-user-form";

const roleLabels = {
  admin: "Administraator",
  entrant: "Sisestaja",
  representative: "Kõrgkooli esindaja",
  awarder: "Autasustaja",
  director: "Direktor",
} as const;

export default async function EventUsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ school?: string }>;
}) {
  const { eventId } = await params;
  const { school: requestedSchool } = await searchParams;
  const access = await requireEventAdminView(eventId);
  const lodgingEnabled = await isEventLodgingEnabled(eventId);
  const db = getDatabase();
  const [allUsers, schoolList, lodgingSchoolList, memberships] =
    await Promise.all([
      db
        .select({ id: users.id, username: users.username })
        .from(users)
        .where(eq(users.status, "active"))
        .orderBy(asc(users.username)),
      db
        .select({
          id: institutions.id,
          name: institutions.name,
          schoolId: institutions.schoolId,
        })
        .from(institutions)
        .where(eq(institutions.eventId, eventId))
        .orderBy(asc(institutions.name)),
      db
        .select({
          id: lodgingSchools.id,
          name: lodgingSchools.name,
          schoolId: lodgingSchools.schoolId,
        })
        .from(lodgingSchools)
        .where(eq(lodgingSchools.eventId, eventId))
        .orderBy(asc(lodgingSchools.name)),
      db
        .select({
          userId: eventUsers.userId,
          username: users.username,
          role: eventUsers.role,
          institutionName: institutions.name,
          lodgingSchoolName: lodgingSchools.name,
        })
        .from(eventUsers)
        .innerJoin(users, eq(users.id, eventUsers.userId))
        .leftJoin(
          representativeAssignments,
          and(
            eq(representativeAssignments.eventId, eventUsers.eventId),
            eq(representativeAssignments.userId, eventUsers.userId),
          ),
        )
        .leftJoin(
          institutions,
          eq(institutions.id, representativeAssignments.institutionId),
        )
        .leftJoin(
          lodgingRepresentativeAssignments,
          and(
            eq(lodgingRepresentativeAssignments.eventId, eventUsers.eventId),
            eq(lodgingRepresentativeAssignments.userId, eventUsers.userId),
          ),
        )
        .leftJoin(
          lodgingSchools,
          eq(
            lodgingSchools.id,
            lodgingRepresentativeAssignments.lodgingSchoolId,
          ),
        )
        .where(eq(eventUsers.eventId, eventId))
        .orderBy(asc(users.username)),
    ]);

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUS</span>
          <h1>Kasutajad ja rollid</h1>
          <p>
            Ühel kasutajal on üritusel üks roll: administraator, sisestaja,
            kõrgkooli esindaja, autasustaja või direktor.
          </p>
        </div>
      </header>
      {access.role === "admin" && (
        <section className="data-panel">
          <h2>Määra roll</h2>
          {access.role === "admin" && (
            <AssignUserForm
              eventId={eventId}
              initialInstitutionId={
                schoolList.some((school) => school.id === requestedSchool)
                  ? requestedSchool
                  : undefined
              }
              initialLodgingSchoolId={
                (lodgingEnabled ? lodgingSchoolList : []).find(
                  (school) =>
                    school.schoolId ===
                    schoolList.find((item) => item.id === requestedSchool)
                      ?.schoolId,
                )?.id
              }
              users={allUsers.map((user) => ({
                id: user.id,
                label: user.username,
              }))}
              institutions={schoolList.map((school) => ({
                id: school.id,
                label: school.name,
              }))}
              lodgingSchools={(lodgingEnabled ? lodgingSchoolList : []).map(
                (school) => ({
                  id: school.id,
                  label: school.name,
                }),
              )}
            />
          )}
        </section>
      )}
      <section className="data-panel">
        <h2>Ürituse kasutajad</h2>
        <div className="simple-table">
          <div className="simple-table-row role-table-row simple-table-head">
            <span>Kasutaja</span>
            <span>Roll</span>
            <span>Kõrgkool</span>
            <span>Majutuse kõrgkool</span>
            <span>Tegevus</span>
          </div>
          {memberships.map((membership) => (
            <div
              className="simple-table-row role-table-row"
              key={membership.userId}
            >
              <strong>{membership.username}</strong>
              <span>{roleLabels[membership.role]}</span>
              <span>{membership.institutionName ?? "—"}</span>
              <span>{membership.lodgingSchoolName ?? "—"}</span>
              <span>
                {access.role !== "admin" ? null : membership.userId ===
                  access.user.id ? (
                  <span className="muted-text">Praegune kasutaja</span>
                ) : (
                  <RemoveEventUserForm
                    eventId={eventId}
                    userId={membership.userId}
                    username={membership.username}
                  />
                )}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
