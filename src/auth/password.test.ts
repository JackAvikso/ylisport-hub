import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("paroolid", () => {
  it("räsib parooli Argon2id abil ja kontrollib õiget parooli", async () => {
    const passwordHash = await hashPassword("Turvaline-parool-2026");
    expect(passwordHash).toMatch(/^\$argon2id\$/);
    await expect(
      verifyPassword(passwordHash, "Turvaline-parool-2026"),
    ).resolves.toBe(true);
    await expect(
      verifyPassword(passwordHash, "Vale-parool-2026"),
    ).resolves.toBe(false);
  });

  it("ei luba liiga lühikest parooli", async () => {
    await expect(hashPassword("lyhike")).rejects.toThrow("vähemalt 12");
  });
});
