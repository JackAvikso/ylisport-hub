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
  it("nõuab nime ja korrektset kasutajanime", () => {
    expect(
      createUserSchema.safeParse({ username: "vigane@nimi", displayName: "" })
        .success,
    ).toBe(false);
  });
  it("lubab olemasoleva konto e-posti eemaldada", () => {
    expect(updateUserSchema.parse({ displayName: "Mari", email: "" })).toEqual({
      displayName: "Mari",
      email: null,
    });
  });
});
