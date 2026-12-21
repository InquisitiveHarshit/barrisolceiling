import { NextResponse } from "next/server";
import connectDB from "@/lib/db";

// Always evaluated at request time; never cached.
export const dynamic = "force-dynamic";

/**
 * Lightweight health / keep-warm endpoint.
 *
 * Point an uptime monitor (UptimeRobot, cron-job.org, ...) at
 *   https://barrisolceiling.com/api/health
 * every 4 minutes. That keeps the LiteSpeed Node process from hitting its
 * 300s idle exit ("lsnode: no request in 300 seconds, exit") and keeps the
 * MongoDB connection warm, so Googlebot never lands on a cold start.
 *
 * Returns 503 if the database is unreachable so the monitor can alert.
 */
export async function GET() {
  try {
    await connectDB();
    return NextResponse.json(
      { ok: true, db: "up", uptime: Math.round(process.uptime()) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("[health] database check failed:", error?.message);
    return NextResponse.json(
      { ok: false, db: "down" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function HEAD() {
  const res = await GET();
  return new NextResponse(null, { status: res.status, headers: res.headers });
}
