import { describe, expect, it } from "vitest";
import { createUserSchema, updateUserSchema } from "./user";
describe("kasutaja loomine ilma e-postita", () => {
  it("normaliseerib kasutajanime ja säilitab nime", () => {
    expect(
      createUserSchema.parse({
        username: " Mari.Tamm ",
        displayName: " Mari Tamm ",
      }),
    ).toEqual({ username: "mari.tamm", displayName: "Mari Tamm" });
  });
  it.each(["Jüri Õun", "mari@kool.ee", "kasutaja+üks", "学校 kasutaja"])(
    "lubab kasutajanimes eri märke: %s",
    (username) => {
      expect(
        createUserSchema.parse({ username, displayName: "Kasutaja" }).username,
      ).toBe(username.toLowerCase());
    },
  );
  it("nõuab kasutaja nime", () => {
    expect(
      createUserSchema.safeParse({ username: "vigane@nimi", displayName: "" })
        .success,
    ).toBe(false);
  });
  it.each(["", "  ", "a", "a".repeat(81)])(
    "kontrollib kasutajanime pikkust: %s",
    (username) => {
      expect(
        createUserSchema.safeParse({ username, displayName: "Kasutaja" })
          .success,
      ).toBe(false);
    },
  );
  it("muudab konto nime", () => {
    expect(updateUserSchema.parse({ displayName: "Mari" })).toEqual({
      displayName: "Mari",
    });
  });
});
