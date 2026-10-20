import { and, asc, eq } from "drizzle-orm";
import { requireEventAdmin } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  eventUsers,
  institutions,
  lodgingRepresentativeAssignments,
  lodgingSchools,
  representativeAssignments,
  users,
} from "@/db/schema";
import { AssignUserForm } from "./assign-user-form";
import { removeEventUserAction } from "./actions";

const roleLabels = {
  admin: "Administraator",
  entrant: "Sisestaja",
  representative: "Kõrgkooli esindaja",
} as const;

export default async function EventUsersPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAdmin(eventId);
  const db = getDatabase();
  const [allUsers, schoolList, lodgingSchoolList, memberships] =
    await Promise.all([
      db
        .select({ id: users.id, username: users.username })
        .from(users)
        .where(eq(users.status, "active"))
        .orderBy(asc(users.username)),
      db
        .select({ id: institutions.id, name: institutions.name })
        .from(institutions)
        .where(eq(institutions.eventId, eventId))
        .orderBy(asc(institutions.name)),
      db
        .select({ id: lodgingSchools.id, name: lodgingSchools.name })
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
            Üks kasutaja võib olla üritusel administraator, sisestaja või ühe
            kõrgkooli esindaja.
          </p>
        </div>
      </header>
      <section className="data-panel">
        <h2>Määra roll</h2>
        <AssignUserForm
          eventId={eventId}
          users={allUsers.map((user) => ({
            id: user.id,
            label: user.username,
          }))}
          institutions={schoolList.map((school) => ({
            id: school.id,
            label: school.name,
          }))}
          lodgingSchools={lodgingSchoolList.map((school) => ({
            id: school.id,
            label: school.name,
          }))}
        />
      </section>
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
                {membership.userId === access.user.id ? (
                  <span className="muted-text">Praegune kasutaja</span>
                ) : (
                  <form action={removeEventUserAction}>
                    <input name="eventId" type="hidden" value={eventId} />
                    <input
                      name="userId"
                      type="hidden"
                      value={membership.userId}
                    />
                    <button className="remove-button" type="submit">
                      Eemalda
                    </button>
                  </form>
                )}
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
