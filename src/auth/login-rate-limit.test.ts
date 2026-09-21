import { describe, expect, it } from "vitest";
import { loginAttemptKey } from "./login-rate-limit";

describe("sisselogimiskatsete võti", () => {
  it("normaliseerib kasutajanime, kuid eristab võrguaadressi", () => {
    expect(loginAttemptKey(" Kohtunik ", "10.0.0.1")).toBe(
      loginAttemptKey("kohtunik", "10.0.0.1"),
    );
    expect(loginAttemptKey("kohtunik", "10.0.0.1")).not.toBe(
      loginAttemptKey("kohtunik", "10.0.0.2"),
    );
  });
});
