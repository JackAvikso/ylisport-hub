import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgres://spordiarvestus:spordiarvestus@localhost:5432/spordiarvestus",
  },
  strict: true,
  verbose: true,
});
