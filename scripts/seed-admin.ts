import { eq } from "drizzle-orm";
import { hashPassword } from "../src/auth/password";
import { closeDatabase, getDatabase } from "../src/db/client";
import { users } from "../src/db/schema";

const username = (process.env.ADMIN_USERNAME ?? "admin").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!password) throw new Error("Määra ADMIN_PASSWORD (vähemalt 12 märki).");

const db = getDatabase();
const passwordHash = await hashPassword(password);
const [existing] = await db
  .select({ id: users.id })
  .from(users)
  .where(eq(users.username, username))
  .limit(1);

if (existing) {
  await db
    .update(users)
    .set({
      passwordHash,
      isSystemAdmin: true,
      status: "active",
      mustChangePassword: true,
    })
    .where(eq(users.id, existing.id));
  console.log(`Administraatori ${username} parool uuendatud.`);
} else {
  await db.insert(users).values({
    username,
    passwordHash,
    isSystemAdmin: true,
    mustChangePassword: true,
  });
  console.log(`Administraator ${username} loodud.`);
}

await closeDatabase();
