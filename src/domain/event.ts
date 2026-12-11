import { z } from "zod";

export const eventThemeColors = ["#594388", "#24C9C5", "#29B473"] as const;
export const defaultEventThemeColor = "#29B473" as const;
export const eventThemeColorSchema = z.enum(eventThemeColors);

export const eventInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Ürituse nimi peab olema vähemalt 3 märki.")
      .max(240),
    publicSlug: z
      .string()
      .trim()
      .min(3, "Avalik aadress peab olema vähemalt 3 märki.")
      .max(160)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Avaliku aadressi lõpp: kasuta ainult väiketähti (a–z), numbreid ja sidekriipse, näiteks talimangud-2026.",
      ),
    description: z.string().trim().max(5000).optional(),
    location: z.string().trim().max(240).optional(),
    themeColor: eventThemeColorSchema.optional(),
    individualActivityTopEnabled: z.boolean().optional(),
    individualPodiumTopEnabled: z.boolean().optional(),
    activityCoefficient: z.coerce
      .number()
      .refine((v) => [0, 12, 24, 36].includes(v))
      .default(24),
    activityMinimumParticipants: z.coerce
      .number()
      .int()
      .min(0)
      .max(100000)
      .default(0),
    allowValuableParticipant: z.boolean().optional(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
  })
  .refine((value) => value.endsAt >= value.startsAt, {
    message: "Ürituse lõpp ei saa olla enne algust.",
    path: ["endsAt"],
  });

export type EventInput = z.infer<typeof eventInputSchema>;

export function normalizePublicSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
