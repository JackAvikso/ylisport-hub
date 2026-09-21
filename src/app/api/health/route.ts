import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "spordiarvestus",
    timestamp: new Date().toISOString(),
  });
}

