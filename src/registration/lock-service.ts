import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { auditLogs, sportLocks, sports, users } from "@/db/schema";

const LOCK_DURATION_MS = 2 * 60 * 1000;

export class SportLockError extends Error {
  constructor(
    message: string,
    public readonly owner?: string,
  ) {
    super(message);
  }
}

export async function acquireSportLock(input: {
  eventId: string;
  sportId: string;
  userId: string;
  sessionId: string;
}): Promise<Date> {
  const db = getDatabase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + LOCK_DURATION_MS);
  try {
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`user:${input.userId}`}, 0))`,
      );
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`sport:${input.sportId}`}, 0))`,
      );
      await tx.delete(sportLocks).where(lt(sportLocks.expiresAt, now));
      const [otherSport] = await tx
        .select({ sportName: sports.name })
        .from(sportLocks)
        .innerJoin(sports, eq(sports.id, sportLocks.sportId))
        .where(
          and(
            eq(sportLocks.ownerUserId, input.userId),
            ne(sportLocks.sportId, input.sportId),
            gt(sportLocks.expiresAt, now),
          ),
        )
        .limit(1);
      if (otherSport)
        throw new SportLockError(
          `Sul on juba muutmiseks avatud spordiala „${otherSport.sportName}“. Salvesta ja sule see enne.`,
        );
      const [existing] = await tx
        .select({
          ownerUserId: sportLocks.ownerUserId,
          sessionId: sportLocks.sessionId,
          username: users.username,
        })
        .from(sportLocks)
        .innerJoin(users, eq(users.id, sportLocks.ownerUserId))
        .where(
          and(
            eq(sportLocks.sportId, input.sportId),
            gt(sportLocks.expiresAt, now),
          ),
        )
        .limit(1);
      if (
        existing &&
        (existing.ownerUserId !== input.userId ||
          existing.sessionId !== input.sessionId)
      ) {
        throw new SportLockError(
          "Spordiala muudab praegu teine kasutaja.",
          existing.username,
        );
      }
      await tx
        .insert(sportLocks)
        .values({
          sportId: input.sportId,
          ownerUserId: input.userId,
          sessionId: input.sessionId,
          acquiredAt: now,
          heartbeatAt: now,
          expiresAt,
        })
        .onConflictDoUpdate({
          target: sportLocks.sportId,
          set: {
            ownerUserId: input.userId,
            sessionId: input.sessionId,
            heartbeatAt: now,
            expiresAt,
          },
        });
    });
  } catch (error) {
    if (error instanceof SportLockError) throw error;
    throw new SportLockError(
      "Spordiala muutmislukku ei õnnestunud võtta. Proovi uuesti.",
    );
  }
  return expiresAt;
}

export async function renewSportLock(input: {
  sportId: string;
  userId: string;
  sessionId: string;
}): Promise<boolean> {
  const now = new Date();
  const rows = await getDatabase()
    .update(sportLocks)
    .set({
      heartbeatAt: now,
      expiresAt: new Date(now.getTime() + LOCK_DURATION_MS),
    })
    .where(
      and(
        eq(sportLocks.sportId, input.sportId),
        eq(sportLocks.ownerUserId, input.userId),
        eq(sportLocks.sessionId, input.sessionId),
        gt(sportLocks.expiresAt, now),
      ),
    )
    .returning({ sportId: sportLocks.sportId });
  return rows.length === 1;
}

export async function releaseSportLock(input: {
  sportId: string;
  userId: string;
  sessionId: string;
}): Promise<void> {
  await getDatabase()
    .delete(sportLocks)
    .where(
      and(
        eq(sportLocks.sportId, input.sportId),
        eq(sportLocks.ownerUserId, input.userId),
        eq(sportLocks.sessionId, input.sessionId),
      ),
    );
}

export async function forceReleaseSportLock(input: {
  eventId: string;
  sportId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDatabase();
  await db.transaction(async (tx) => {
    const [lock] = await tx
      .select()
      .from(sportLocks)
      .where(eq(sportLocks.sportId, input.sportId))
      .limit(1);
    if (!lock) return;
    await tx.delete(sportLocks).where(eq(sportLocks.sportId, input.sportId));
    await tx.insert(auditLogs).values({
      eventId: input.eventId,
      actorUserId: input.actorUserId,
      action: "sport.lock_force_released",
      entityType: "sport",
      entityId: input.sportId,
      previousValue: {
        ownerUserId: lock.ownerUserId,
        expiresAt: lock.expiresAt,
      },
    });
  });
}
