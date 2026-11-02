import { z } from "zod";
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email("Sisesta korrektne e-posti aadress.");
export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Sisesta vähemalt kahe märgiga kasutajanimi.")
    .max(80)
    .regex(
      /^[a-z0-9._-]+$/,
      "Kasuta kasutajanimes tähti, numbreid, punkti, sidekriipsu või alakriipsu.",
    ),
  displayName: z.string().trim().min(1, "Sisesta kasutaja nimi.").max(120),
});
export const updateUserSchema = z.object({
  displayName: z.string().trim().min(1, "Sisesta kasutaja nimi.").max(120),
  email: z
    .union([emailSchema, z.literal("")])
    .transform((value) => value || null),
});
