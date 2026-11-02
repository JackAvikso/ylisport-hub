import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events, eventUsers, sessions, users } from "@/db/schema";

const SESSION_COOKIE = "spordiarvestus_session";
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

export type CurrentUser = {
  sessionId: string;
  id: string;
  username: string;
  isSystemAdmin: boolean;
  mustChangePassword: boolean;
  appearance: "light" | "dark";
};

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const db = getDatabase();

  await db.insert(sessions).values({
    userId,
    tokenHash: hashSessionToken(token),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await getDatabase()
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashSessionToken(token)));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDatabase();
  const [row] = await db
    .select({
      sessionId: sessions.id,
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      isSystemAdmin: users.isSystemAdmin,
      mustChangePassword: users.mustChangePassword,
      appearance: users.appearance,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, hashSessionToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.status, "active"),
      ),
    )
    .limit(1);

  if (!row) return null;
  await db
    .update(sessions)
    .set({ lastSeenAt: new Date() })
    .where(eq(sessions.id, row.sessionId));

  return {
    sessionId: row.sessionId,
    id: row.id,
    username: row.displayName ?? row.username,
    isSystemAdmin: row.isSystemAdmin,
    mustChangePassword: row.mustChangePassword,
    appearance: row.appearance === "dark" ? "dark" : "light",
  };
}

export async function requireCurrentUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireSystemAdmin(): Promise<CurrentUser> {
  const user = await requireCurrentUser();
  if (!user.isSystemAdmin) redirect("/haldus?error=forbidden");
  return user;
}

export type EventAccess = {
  user: CurrentUser;
  role: "admin" | "entrant" | "representative" | "awarder" | "director";
};

export async function requireEventAccess(
  eventId: string,
): Promise<EventAccess> {
  const user = await requireCurrentUser();
  if (user.isSystemAdmin) return { user, role: "admin" };

  const [membership] = await getDatabase()
    .select({ role: eventUsers.role })
    .from(eventUsers)
    .where(and(eq(eventUsers.eventId, eventId), eq(eventUsers.userId, user.id)))
    .limit(1);

  if (!membership) redirect("/haldus?error=forbidden");
  return { user, role: membership.role };
}

export async function requireEventAdmin(eventId: string): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role !== "admin")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}

export async function requireEventStaffAccess(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role === "representative" || access.role === "awarder")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}

export async function requireEventEditor(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role !== "admin" && access.role !== "entrant")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  const [event] = await getDatabase()
    .select({ status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || event.status === "finished")
    redirect(`/haldus/uritused/${eventId}?error=event-finished`);
  return access;
}

export async function requireEventAdminView(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role !== "admin" && access.role !== "director")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}
export async function requireEventRegistrationView(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role === "awarder")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}
export async function requireEventRegistrationEditor(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role === "director" || access.role === "awarder")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}
export async function requireEventAwardView(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role === "representative")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}
export async function requireEventAwardEditor(
  eventId: string,
): Promise<EventAccess> {
  const access = await requireEventAccess(eventId);
  if (access.role !== "admin" && access.role !== "awarder")
    redirect(`/haldus/uritused/${eventId}?error=forbidden`);
  return access;
}
