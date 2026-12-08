import { z } from "zod";

const optionalBoolean = z.preprocess(
  (value) => value === true || value === "true" || value === "on",
  z.boolean(),
);

export const sportInputSchema = z
  .object({
    tournamentUrl: z
      .string()
      .trim()
      .url()
      .refine((v) => /^https?:\/\//i.test(v), "Kasuta http või https linki.")
      .or(z.literal(""))
      .nullish(),
    name: z
      .string()
      .trim()
      .min(2, "Spordiala nimi peab olema vähemalt 2 märki.")
      .max(240),
    startsAt: z.coerce.date(),
    sexMode: z.enum(["mixed", "separate"]),
    form: z.enum(["individual", "team"]),
    hasFinalRound: optionalBoolean.default(false),
    allowMixedInstitutions: optionalBoolean.default(false),
    teamMinWomen: z.preprocess(
      (value) => (value === "" || value == null ? undefined : value),
      z.coerce.number().int().min(0).max(50).optional(),
    ),
    teamMinSize: z.coerce.number().int().min(2).max(50).optional(),
    teamMaxSize: z.coerce.number().int().min(2).max(50).optional(),
    pointsSegmentsCount: z.coerce.number().int().min(2).max(30).optional(),
    resultType: z.enum([
      "points",
      "manual_place",
      "time",
      "points_and_time",
      "non_stop",
      "combined_stages",
    ]),
    combinedStages: z
      .array(
        z.object({
          name: z.string().trim().max(80).optional(),
          kind: z.enum(["place", "time", "points", "distance"]),
          unit: z.enum(["cm", "m"]).optional(),
          direction: z.enum(["ascending", "descending"]),
        }),
      )
      .min(2)
      .max(30)
      .optional(),
    distanceUnit: z.enum(["cm", "m"]).optional(),
    pointsDirection: z.enum(["ascending", "descending"]).optional(),
    timeDirection: z.enum(["ascending", "descending"]).optional(),
    combinedPrimary: z.enum(["points", "time"]).optional(),
    timeHasSeparateStart: optionalBoolean.default(false),
    includeInPerformance: optionalBoolean.default(false),
    allowRectorDoublePoints: optionalBoolean.default(false),
    openToRepresentatives: optionalBoolean.default(false),
  })
  .superRefine((value, context) => {
    if (
      value.resultType === "combined_stages" &&
      (!value.combinedStages || value.hasFinalRound)
    ) {
      context.addIssue({
        code: "custom",
        path: ["combinedStages"],
        message:
          "Kombineeri vajab 2–30 vahetulemust ja seda kasutatakse ilma eraldi finaalita.",
      });
    }
    if (
      value.form === "team" &&
      (value.teamMinWomen ?? 0) > (value.teamMaxSize ?? 0)
    )
      context.addIssue({
        code: "custom",
        path: ["teamMinWomen"],
        message:
          "Minimaalne naisosalejate arv ei tohi ületada võistkonna maksimumi.",
      });
    if (value.resultType === "combined_stages" && value.form !== "individual") {
      context.addIssue({
        code: "custom",
        path: ["form"],
        message: "Kombineeri on individuaalala.",
      });
    }
    if (value.resultType === "non_stop" && value.form !== "individual") {
      context.addIssue({
        code: "custom",
        path: ["form"],
        message: "Non-Stop on individuaalala.",
      });
    }
    if (
      value.form === "team" &&
      (value.teamMaxSize == null || value.teamMaxSize > 50)
    ) {
      context.addIssue({
        code: "custom",
        path: ["teamMaxSize"],
        message: "Võistkonna maksimum peab olema 2–50.",
      });
    }
    if (
      value.form === "team" &&
      (value.teamMinSize == null ||
        value.teamMinSize < 2 ||
        value.teamMinSize > (value.teamMaxSize ?? 0))
    ) {
      context.addIssue({
        code: "custom",
        path: ["teamMinSize"],
        message:
          "Võistkonna miinimum peab olema vähemalt 2 ega tohi ületada maksimumi.",
      });
    }
    if (
      value.resultType === "points" &&
      value.pointsSegmentsCount !== undefined &&
      (value.pointsSegmentsCount < 2 || value.pointsSegmentsCount > 30)
    ) {
      context.addIssue({
        code: "custom",
        path: ["pointsSegmentsCount"],
        message: "Vahetulemuste arv peab olema 2–30.",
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
    allowRectorDoublePoints:
      value.resultType === "combined_stages" && value.allowRectorDoublePoints,
    allowMixedInstitutions:
      value.form === "team" && value.allowMixedInstitutions,
    teamMinWomen: value.form === "team" ? (value.teamMinWomen ?? null) : null,
    teamMaxSize: value.form === "individual" ? null : value.teamMaxSize!,
    teamMinSize: value.form === "individual" ? null : value.teamMinSize!,
    distanceUnit:
      value.resultType === "points" ? (value.distanceUnit ?? null) : null,
    pointsSegmentsCount:
      value.resultType === "points"
        ? (value.pointsSegmentsCount ?? null)
        : null,
    combinedStages:
      value.resultType === "combined_stages"
        ? value.combinedStages!.map((stage) =>
            stage.kind === "place"
              ? { ...stage, direction: "ascending" as const }
              : stage,
          )
        : null,
    pointsDirection:
      value.resultType === "points" ||
      value.resultType === "points_and_time" ||
      value.resultType === "non_stop"
        ? value.resultType === "non_stop"
          ? "descending"
          : value.pointsDirection!
        : null,
    timeDirection:
      value.resultType === "time" ? (value.timeDirection ?? "ascending") : null,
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
