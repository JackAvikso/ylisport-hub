import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDatabase } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    await getDatabase().execute(sql`select 1`);
    return NextResponse.json(
      { status: "ok", service: "spordiarvestus", database: "ok", timestamp },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        service: "spordiarvestus",
        database: "unavailable",
        timestamp,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
