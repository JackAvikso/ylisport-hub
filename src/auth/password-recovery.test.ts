import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { getDatabase, closeDatabase } from "@/db/client";
import {
  users,
  sessions,
  passwordTokens,
  auditLogs,
  loginAttempts,
} from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";
import {
  allowPasswordRequest,
  consumePasswordLink,
  issuePasswordLink,
  passwordTokenHash,
  validPasswordToken,
} from "./password-recovery";
const mail = vi.hoisted(() => ({ token: "" }));
vi.mock("./mail", () => ({
  sendPasswordMail: vi.fn(async (_to: string, token: string) => {
    mail.token = token;
  }),
}));
describe("paroolilinkide vorming", () => {
  it("nõuab juhuslikku 32-baidist tokenit", () => {
    expect(validPasswordToken("a".repeat(43))).toBe(true);
    expect(validPasswordToken("abc")).toBe(false);
    expect(passwordTokenHash("secret")).not.toContain("secret");
  });
});
const enabled = process.env.RUN_LOCAL_AUTH_TESTS === "1";
describe.skipIf(!enabled)("kohaliku paroolitaastamise tehingud", () => {
  const ids: string[] = [];
  const keys: string[] = [];
  const db = getDatabase;
  async function account() {
    const email = `auth-test-${randomUUID()}@example.test`;
    const [user] = await db()
      .insert(users)
      .values({
        username: email,
        email,
        passwordHash: await hashPassword("OldTestPassword123!"),
        mustChangePassword: true,
      })
      .returning();
    ids.push(user.id);
    return user;
  }
  afterAll(async () => {
    for (const id of ids) {
      await db().delete(auditLogs).where(eq(auditLogs.actorUserId, id));
      await db().delete(users).where(eq(users.id, id));
    }
    for (const key of keys)
      await db()
        .delete(loginAttempts)
        .where(
          eq(loginAttempts.keyHash, passwordTokenHash(`password-mail:${key}`)),
        );
    await closeDatabase();
  });
  it("kasutab tokeni üks kord, muudab parooli ja lõpetab kõik seansid", async () => {
    const u = await account();
    await db()
      .insert(sessions)
      .values({
        userId: u.id,
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      });
    await issuePasswordLink(u.id, true);
    const token = mail.token;
    const answers = await Promise.all([
      consumePasswordLink(token, "NewTestPassword123!"),
      consumePasswordLink(token, "NewTestPassword123!"),
    ]);
    expect(answers.sort()).toEqual([false, true]);
    const [saved] = await db().select().from(users).where(eq(users.id, u.id));
    expect(
      await verifyPassword(saved.passwordHash, "NewTestPassword123!"),
    ).toBe(true);
    expect(saved.mustChangePassword).toBe(false);
    expect(saved.emailVerifiedAt).not.toBeNull();
    expect(
      await db().select().from(sessions).where(eq(sessions.userId, u.id)),
    ).toHaveLength(0);
  });
  it("tühistab varasema kutse ning keeldub aegunud ja blokeeritud kontode linkidest", async () => {
    const u = await account();
    await issuePasswordLink(u.id, false);
    const first = mail.token;
    await issuePasswordLink(u.id, false);
    expect(await consumePasswordLink(first, "NewTestPassword123!")).toBe(false);
    await db()
      .update(passwordTokens)
      .set({ expiresAt: new Date(0) })
      .where(eq(passwordTokens.userId, u.id));
    expect(await consumePasswordLink(mail.token, "NewTestPassword123!")).toBe(
      false,
    );
    await issuePasswordLink(u.id, false);
    await db()
      .update(users)
      .set({ status: "blocked" })
      .where(eq(users.id, u.id));
    expect(await consumePasswordLink(mail.token, "NewTestPassword123!")).toBe(
      false,
    );
  });
  it("ei aktsepteeri pärast e-posti muutmist vana linki", async () => {
    const u = await account();
    await issuePasswordLink(u.id, false);
    await db()
      .update(users)
      .set({ email: `changed-${randomUUID()}@example.test` })
      .where(eq(users.id, u.id));
    expect(await consumePasswordLink(mail.token, "NewTestPassword123!")).toBe(
      false,
    );
  });
  it("piirab paralleelsed saatmistaotlused atomaarse loenduriga", async () => {
    const key = `test:${randomUUID()}`;
    keys.push(key);
    const allowed = await Promise.all(
      Array.from({ length: 8 }, () => allowPasswordRequest(key, 5)),
    );
    expect(allowed.filter(Boolean)).toHaveLength(5);
  });
});
