import { describe, expect, it } from "vitest";
import { createUserSchema } from "./user";

describe("kasutajakonto sisend", () => {
  it("normaliseerib kasutajanime väiketähtedeks", () => {
    const parsed = createUserSchema.parse({
      username: "Kohtunik.1",
      temporaryPassword: "Ajutine-Parool-2026",
    });
    expect(parsed.username).toBe("kohtunik.1");
  });

  it("keelab lühikese ajutise parooli", () => {
    expect(
      createUserSchema.safeParse({
        username: "kohtunik",
        temporaryPassword: "lyhike",
      }).success,
    ).toBe(false);
  });
});
