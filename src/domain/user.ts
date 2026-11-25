import { z } from "zod";
export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Sisesta vähemalt kahe märgiga kasutajanimi.")
    .max(80),
  displayName: z.string().trim().min(1, "Sisesta kasutaja nimi.").max(120),
});
export const updateUserSchema = z.object({
  displayName: z.string().trim().min(1, "Sisesta kasutaja nimi.").max(120),
});
