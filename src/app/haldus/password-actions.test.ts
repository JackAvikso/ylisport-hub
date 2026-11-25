import { randomUUID } from "node:crypto";
import { afterAll, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { closeDatabase, getDatabase } from "@/db/client";
import { users, sessions, passwordTokens } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/auth/password";
import { changeOwnPasswordAction } from "./password-actions";

const identity = vi.hoisted(() => ({ id: "", sessionId: "" }));
vi.mock("@/auth/session", () => ({ requireCurrentUser: async () => identity }));
const enabled = process.env.RUN_LOCAL_AUTH_TESTS === "1";
afterAll(async () => {
  if (identity.id)
    await getDatabase().delete(users).where(eq(users.id, identity.id));
  await closeDatabase();
});

it.skipIf(!enabled)(
  "checks the current password, changes only own password, and revokes other sessions and reset links",
  async () => {
    const db = getDatabase();
    const [user] = await db
      .insert(users)
      .values({
        username: `password-test-${randomUUID()}`,
        passwordHash: await hashPassword("OldPassword123!"),
      })
      .returning();
    identity.id = user.id;
    const active = await db
      .insert(sessions)
      .values(
        [1, 2].map(() => ({
          userId: user.id,
          tokenHash: randomUUID(),
          expiresAt: new Date(Date.now() + 60000),
        })),
      )
      .returning();
    identity.sessionId = active[0].id;
    await db
      .insert(passwordTokens)
      .values({
        userId: user.id,
        tokenHash: randomUUID(),
        email: "test@example.test",
        expiresAt: new Date(Date.now() + 60000),
      });
    const form = new FormData();
    form.set("currentPassword", "wrong");
    form.set("password", "NewPassword123!");
    form.set("confirmation", "NewPassword123!");
    expect(await changeOwnPasswordAction({}, form)).toEqual({
      error: "Praegune parool ei ole õige.",
    });
    expect(
      await db.select().from(sessions).where(eq(sessions.userId, user.id)),
    ).toHaveLength(2);
    form.set("currentPassword", "OldPassword123!");
    form.set("confirmation", "different");
    expect((await changeOwnPasswordAction({}, form)).error).toBeTruthy();
    form.set("password", "short");
    form.set("confirmation", "short");
    expect((await changeOwnPasswordAction({}, form)).error).toBeTruthy();
    form.set("password", "NewPassword123!");
    form.set("confirmation", "NewPassword123!");
    expect(await changeOwnPasswordAction({}, form)).toEqual({ success: true });
    const [updated] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id));
    expect(await verifyPassword(updated.passwordHash!, "NewPassword123!")).toBe(
      true,
    );
    expect(await verifyPassword(updated.passwordHash!, "OldPassword123!")).toBe(
      false,
    );
    expect(
      (
        await db.select().from(sessions).where(eq(sessions.userId, user.id))
      ).map((row) => row.id),
    ).toEqual([identity.sessionId]);
    expect(
      await db
        .select()
        .from(passwordTokens)
        .where(eq(passwordTokens.userId, user.id)),
    ).toHaveLength(0);
  },
);
