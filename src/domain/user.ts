import { z } from "zod";

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Kasutajanimi peab olema vähemalt 3 märki.")
    .max(120)
    .regex(
      /^[a-z0-9._-]+$/,
      "Kasutajanimi võib sisaldada väiketähti, numbreid, punkti, sidekriipsu ja alakriipsu.",
    ),
  temporaryPassword: z
    .string()
    .min(12, "Ajutine parool peab olema vähemalt 12 märki."),
});
