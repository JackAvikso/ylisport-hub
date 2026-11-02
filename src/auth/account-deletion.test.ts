import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { eq, or } from "drizzle-orm";
import { getDatabase, closeDatabase } from "@/db/client";
import {
  users,
  events,
  eventUsers,
  sessions,
  passwordTokens,
  sports,
  sportLocks,
  entries,
  results,
  auditLogs,
} from "@/db/schema";
import { deleteAccount, auditActorLabel } from "./account-deletion";

it("eristab kustutatud kasutajad süsteemist ja samanimelistest kontodest", () => {
  expect(
    auditActorLabel(null, {
      deletedActor: { id: "old-id", displayName: "Mari" },
    }),
  ).toBe("Mari (kustutatud · old-id)");
  expect(auditActorLabel(null, null)).toBe("Süsteem");
  expect(auditActorLabel("Mari", null)).toBe("Mari");
});
const enabled = process.env.RUN_LOCAL_ACCOUNT_TESTS === "1";
describe.skipIf(!enabled)("konto kustutamise kohalikud tehingud", () => {
  const ids: string[] = [];
  const eventIds: string[] = [];
  async function account(admin = false) {
    if (
      !["localhost", "127.0.0.1"].includes(
        new URL(process.env.DATABASE_URL!).hostname,
      )
    )
      throw Error("Local only");
    const [u] = await getDatabase()
      .insert(users)
      .values({
        username: randomUUID(),
        displayName: "Delete Test",
        email: randomUUID() + "@example.test",
        passwordHash: "unused",
        isSystemAdmin: admin,
      })
      .returning();
    ids.push(u.id);
    return u;
  }
  afterAll(async () => {
    for (const id of eventIds)
      await getDatabase().delete(events).where(eq(events.id, id));
    for (const id of ids) {
      await getDatabase()
        .delete(auditLogs)
        .where(or(eq(auditLogs.actorUserId, id), eq(auditLogs.entityId, id)));
      await getDatabase().delete(users).where(eq(users.id, id));
    }
    await closeDatabase();
  });
  it("keelab enda, tavakasutaja ja aegunud kinnitusega kustutamise", async () => {
    const admin = await account(true),
      target = await account();
    await expect(
      deleteAccount({
        actorId: admin.id,
        userId: admin.id,
        displayName: admin.displayName!,
        email: admin.email,
      }),
    ).rejects.toThrow("Enda kontot");
    await expect(
      deleteAccount({
        actorId: target.id,
        userId: admin.id,
        displayName: admin.displayName!,
        email: admin.email,
      }),
    ).rejects.toThrow("süsteemi administraator");
    await expect(
      deleteAccount({
        actorId: admin.id,
        userId: target.id,
        displayName: "Stale name",
        email: target.email,
      }),
    ).rejects.toThrow("vahepeal muutunud");
    expect(
      await getDatabase().select().from(users).where(eq(users.id, target.id)),
    ).toHaveLength(1);
  });
  it("kahe administraatori samaaegne kustutamine jätab vähemalt ühe alles", async () => {
    const a = await account(true),
      b = await account(true);
    const outcomes = await Promise.allSettled([
      deleteAccount({
        actorId: a.id,
        userId: b.id,
        displayName: b.displayName!,
        email: b.email,
      }),
      deleteAccount({
        actorId: b.id,
        userId: a.id,
        displayName: a.displayName!,
        email: a.email,
      }),
    ]);
    expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const remaining = await getDatabase()
      .select()
      .from(users)
      .where(or(eq(users.id, a.id), eq(users.id, b.id)));
    expect(remaining).toHaveLength(1);
  });
  it("eemaldab ligipääsud ning säilitab tulemuse, registreeringu ja eristatava auditi", async () => {
    const db = getDatabase(),
      admin = await account(true),
      target = await account();
    const [event] = await db
      .insert(events)
      .values({ name: "Account deletion fixture", publicSlug: randomUUID() })
      .returning();
    eventIds.push(event.id);
    await db
      .insert(eventUsers)
      .values({ eventId: event.id, userId: target.id, role: "entrant" });
    const [session] = await db
      .insert(sessions)
      .values({
        userId: target.id,
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      })
      .returning();
    await db
      .insert(passwordTokens)
      .values({
        email: target.email!,
        userId: target.id,
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      });
    const [sport] = await db
      .insert(sports)
      .values({
        eventId: event.id,
        name: "Fixture",
        normalizedName: "fixture",
        displayOrder: 1,
        startsAt: new Date(),
        form: "individual",
        sexMode: "mixed",
        resultType: "manual_place",
      })
      .returning();
    await db
      .insert(sportLocks)
      .values({
        sportId: sport.id,
        ownerUserId: target.id,
        sessionId: session.id,
        expiresAt: new Date(Date.now() + 60000),
      });
    const [entry] = await db
      .insert(entries)
      .values({
        sportId: sport.id,
        kind: "individual",
        category: "mixed",
        registeredByUserId: target.id,
      })
      .returning();
    await db
      .insert(results)
      .values({ entryId: entry.id, status: "valid", manualPlace: 1 });
    const [audit] = await db
      .insert(auditLogs)
      .values({
        eventId: event.id,
        actorUserId: target.id,
        action: "result.updated",
        entityType: "entry",
        entityId: entry.id,
        metadata: { original: "preserved" },
      })
      .returning();
    await deleteAccount({
      actorId: admin.id,
      userId: target.id,
      displayName: target.displayName!,
      email: target.email,
    });
    expect(
      await db.select().from(users).where(eq(users.id, target.id)),
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(eventUsers)
        .where(eq(eventUsers.userId, target.id)),
    ).toHaveLength(0);
    expect(
      await db.select().from(sessions).where(eq(sessions.userId, target.id)),
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(passwordTokens)
        .where(eq(passwordTokens.userId, target.id)),
    ).toHaveLength(0);
    expect(
      await db
        .select()
        .from(sportLocks)
        .where(eq(sportLocks.sportId, sport.id)),
    ).toHaveLength(0);
    const [saved] = await db
      .select()
      .from(entries)
      .where(eq(entries.id, entry.id));
    expect(saved.registeredByUserId).toBeNull();
    const [result] = await db
      .select()
      .from(results)
      .where(eq(results.entryId, entry.id));
    expect(result.manualPlace).toBe(1);
    const [log] = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.id, audit.id));
    expect(log.actorUserId).toBeNull();
    expect(log.metadata).toMatchObject({
      original: "preserved",
      deletedActor: {
        id: target.id,
        displayName: target.displayName,
        email: target.email,
      },
    });
  });
});
