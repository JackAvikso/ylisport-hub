import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { getDatabase, closeDatabase } from "@/db/client";
import { auditLogs, passwordTokens, sessions, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { setAccountPassword } from "./admin-password";

const ids: string[] = [];
const enabled = process.env.RUN_LOCAL_AUTH_TESTS === "1";
describe.skipIf(!enabled)("administraatori paroolihaldus", () => {
  async function account(admin = false, blocked = false) {
    const [user] = await getDatabase()
      .insert(users)
      .values({
        username: `admin-password-${randomUUID()}`,
        passwordHash: await hashPassword("OldPassword123!"),
        isSystemAdmin: admin,
        status: blocked ? "blocked" : "active",
        mustChangePassword: false,
      })
      .returning();
    ids.push(user.id);
    return user;
  }
  async function session(userId: string) {
    const [row] = await getDatabase()
      .insert(sessions)
      .values({
        userId,
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      })
      .returning();
    return row;
  }
  afterAll(async () => {
    if (ids.length) {
      await getDatabase()
        .delete(auditLogs)
        .where(inArray(auditLogs.entityId, ids));
      await getDatabase().delete(users).where(inArray(users.id, ids));
    }
    await closeDatabase();
  });
  it("keelab tavakasutajal ja blokeeritud administraatoril teiste parooli muuta", async () => {
    const regular = await account(),
      blocked = await account(true, true),
      target = await account();
    for (const actor of [regular, blocked])
      await expect(
        setAccountPassword({
          actorId: actor.id,
          actorSessionId: randomUUID(),
          userId: target.id,
          password: "NewPassword123!",
        }),
      ).rejects.toThrow("aktiivne süsteemiadministraator");
    const [unchanged] = await getDatabase()
      .select()
      .from(users)
      .where(eq(users.id, target.id));
    expect(
      await verifyPassword(unchanged.passwordHash, "OldPassword123!"),
    ).toBe(true);
  });
  it("määrab blokeeritud kontole ajutise parooli, lõpetab seansid ja auditeerib ilma saladusteta", async () => {
    const db = getDatabase(),
      actor = await account(true),
      target = await account(false, true);
    const actorSession = await session(actor.id);
    await session(target.id);
    await session(target.id);
    await db
      .insert(passwordTokens)
      .values({
        userId: target.id,
        email: "legacy@example.test",
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      });
    const input = {
      actorId: actor.id,
      actorSessionId: actorSession.id,
      userId: target.id,
      password: "NewPassword123!",
    };
    await expect(
      setAccountPassword({ ...input, password: "short" }),
    ).rejects.toThrow("12–256");
    await expect(
      setAccountPassword({ ...input, password: "x".repeat(257) }),
    ).rejects.toThrow("12–256");
    expect(await setAccountPassword(input)).toEqual({
      mustChangePassword: true,
    });
    const [changed] = await db
      .select()
      .from(users)
      .where(eq(users.id, target.id));
    expect(changed.status).toBe("blocked");
    expect(changed.mustChangePassword).toBe(true);
    expect(await verifyPassword(changed.passwordHash, input.password)).toBe(
      true,
    );
    expect(await verifyPassword(changed.passwordHash, "OldPassword123!")).toBe(
      false,
    );
    expect(
      await db.select().from(sessions).where(eq(sessions.userId, target.id)),
    ).toHaveLength(0);
    expect(
      await db.select().from(sessions).where(eq(sessions.id, actorSession.id)),
    ).toHaveLength(1);
    expect(
      await db
        .select()
        .from(passwordTokens)
        .where(eq(passwordTokens.userId, target.id)),
    ).toHaveLength(0);
    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, target.id));
    expect(logs).toHaveLength(1);
    expect(logs[0].action).toBe("user.password_changed");
    expect(JSON.stringify(logs)).not.toContain(input.password);
    expect(JSON.stringify(logs)).not.toContain(changed.passwordHash);
  });
  it("enda konto muutmine säilitab praeguse seansi ja lõpetab teised", async () => {
    const db = getDatabase(),
      actor = await account(true),
      current = await session(actor.id);
    await session(actor.id);
    expect(
      await setAccountPassword({
        actorId: actor.id,
        actorSessionId: current.id,
        userId: actor.id,
        password: "NewOwnPassword123!",
      }),
    ).toEqual({ mustChangePassword: false });
    expect(
      (
        await db.select().from(sessions).where(eq(sessions.userId, actor.id))
      ).map((row) => row.id),
    ).toEqual([current.id]);
  });
});
