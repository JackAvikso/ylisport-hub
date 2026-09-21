import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let connection: ReturnType<typeof postgres> | undefined;
let database: ReturnType<typeof drizzle<typeof schema>> | undefined;

function getPoolMax() {
  const value = Number(process.env.DATABASE_POOL_MAX ?? 20);
  if (!Number.isInteger(value) || value < 1 || value > 50) {
    throw new Error("DATABASE_POOL_MAX peab olema täisarv vahemikus 1–50.");
  }
  return value;
}

export function getDatabase() {
  if (database) return database;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL ei ole määratud.");
  }

  connection = postgres(databaseUrl, {
    max: getPoolMax(),
    idle_timeout: 20,
    connect_timeout: 10,
  });
  database = drizzle(connection, { schema });
  return database;
}

export async function closeDatabase() {
  await connection?.end();
  connection = undefined;
  database = undefined;
}
