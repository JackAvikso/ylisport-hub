import { z } from "zod";

const optionalBoolean = z.preprocess(
  (value) => value === true || value === "true" || value === "on",
  z.boolean(),
);

export const sportInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Spordiala nimi peab olema vähemalt 2 märki.")
      .max(240),
    startsAt: z.coerce.date(),
    sexMode: z.enum(["mixed", "separate"]),
    form: z.enum(["individual", "team"]),
    teamMaxSize: z.coerce.number().int().min(2).max(10).optional(),
    resultType: z.enum(["points", "manual_place", "time", "points_and_time"]),
    pointsDirection: z.enum(["ascending", "descending"]).optional(),
    combinedPrimary: z.enum(["points", "time"]).optional(),
    timeHasSeparateStart: optionalBoolean.default(false),
    includeInPerformance: optionalBoolean.default(false),
    openToRepresentatives: optionalBoolean.default(false),
  })
  .superRefine((value, context) => {
    if (
      value.form === "team" &&
      (value.teamMaxSize == null ||
        value.teamMaxSize < 2 ||
        value.teamMaxSize > 10)
    ) {
      context.addIssue({
        code: "custom",
        path: ["teamMaxSize"],
        message: "Võistkonna maksimum peab olema 2–10.",
      });
    }
    if (
      (value.resultType === "points" ||
        value.resultType === "points_and_time") &&
      !value.pointsDirection
    ) {
      context.addIssue({
        code: "custom",
        path: ["pointsDirection"],
        message: "Vali, kas punktides on parem suurem või väiksem tulemus.",
      });
    }
    if (value.resultType === "points_and_time" && !value.combinedPrimary) {
      context.addIssue({
        code: "custom",
        path: ["combinedPrimary"],
        message: "Vali kombineeritud tulemuse esmane näitaja.",
      });
    }
  })
  .transform((value) => ({
    ...value,
    teamMaxSize: value.form === "individual" ? null : value.teamMaxSize!,
    pointsDirection:
      value.resultType === "points" || value.resultType === "points_and_time"
        ? value.pointsDirection!
        : null,
    combinedPrimary:
      value.resultType === "points_and_time" ? value.combinedPrimary! : null,
    timeHasSeparateStart:
      value.resultType === "time" || value.resultType === "points_and_time"
        ? value.timeHasSeparateStart
        : false,
  }));

export type SportInput = z.infer<typeof sportInputSchema>;

export function normalizeSportName(name: string): string {
  return name.trim().toLocaleLowerCase("et-EE").replace(/\s+/g, " ");
}

export const registrationDeadlineOptions = [
  10, 15, 20, 30, 45, 60, 90, 120,
] as const;

export function registrationDeadline(startsAt: Date, minutesBefore = 15): Date {
  return new Date(startsAt.getTime() - minutesBefore * 60 * 1000);
}
