import { describe, expect, it } from "vitest";
import { sportInputSchema } from "./sport";
import {
  sportResultOptionFromSettings,
  sportResultOptionLabel,
  sportResultOptions,
  sportResultSettingsFromOption,
} from "./sport-result-option";

describe("spordiala tulemusetüübid", () => {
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
        distanceUnit: option.value === "distance" ? "cm" : undefined,
        combinedStages:
          option.value === "combined_stages"
            ? [
                { kind: "distance", unit: "m", direction: "descending" },
                { kind: "time", direction: "ascending" },
              ]
            : undefined,
        ...settings,
      });

      expect(parsed.timeHasSeparateStart).toBe(settings.timeHasSeparateStart);
      expect(
        sportResultOptionFromSettings(
          parsed.resultType,
          parsed.timeHasSeparateStart,
          parsed.distanceUnit,
        ),
      ).toBe(option.value);
      expect(
        sportResultOptionLabel(
          parsed.resultType,
          parsed.timeHasSeparateStart,
          parsed.distanceUnit,
        ),
      ).toBe(option.label);
    },
  );
});
