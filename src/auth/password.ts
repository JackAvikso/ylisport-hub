import { hash, verify, type Algorithm } from "@node-rs/argon2";

const PASSWORD_OPTIONS = {
  // @node-rs/argon2 ekspordib ambient const enum'i, mis ei ühildu
  // TypeScripti isolatedModules režiimiga. Enum'i Argon2id väärtus on 2.
  algorithm: 2 as Algorithm,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) {
    throw new Error("Parool peab olema vähemalt 12 märki pikk.");
  }
  if (password.length > 256)
    throw new Error("Parool võib olla kuni 256 märki pikk.");
  return hash(password, PASSWORD_OPTIONS);
}

export async function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, password, PASSWORD_OPTIONS);
  } catch {
    return false;
  }
}
