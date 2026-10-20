import { describe, expect, it } from "vitest";
import { sportInputSchema } from "./sport";
import {
  sportResultOptionFromSettings,
  sportResultOptionLabel,
  sportResultOptions,
  sportResultSettingsFromOption,
} from "./sport-result-option";

describe("spordiala ajavalikud", () => {
  it.each(sportResultOptions)(
    "salvestab valiku $label ja taastab selle",
    (option) => {
      const settings = sportResultSettingsFromOption(option.value);
      const parsed = sportInputSchema.parse({
        name: "Näidisala",
        startsAt: "2026-10-20T12:00:00+03:00",
        sexMode: "mixed",
        form: "individual",
        pointsDirection: "descending",
        combinedPrimary: "points",
        ...settings,
      });

      expect(parsed.timeHasSeparateStart).toBe(settings.timeHasSeparateStart);
      expect(
        sportResultOptionFromSettings(
          parsed.resultType,
          parsed.timeHasSeparateStart,
        ),
      ).toBe(option.value);
      expect(
        sportResultOptionLabel(parsed.resultType, parsed.timeHasSeparateStart),
      ).toBe(option.label);
    },
  );
});
