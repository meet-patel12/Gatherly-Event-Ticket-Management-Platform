import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { syncAllEventDatesToWindow } from "@/db/sync-event-dates";

function safeCompareSecret(provided: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function hasValidCronSecret(req: Request): boolean {
  const configured = process.env.CRON_SECRET?.trim();
  if (!configured) return false;

  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : null;
  const headerSecret = req.headers.get("x-cron-secret")?.trim() ?? null;
  const candidate = bearer || headerSecret;

  return Boolean(candidate && safeCompareSecret(candidate, configured));
}

/**
 * POST /api/admin/events/sync-dates
 * Normalizes every event in the database to Dec 14, 2026 – Jan 31, 2027.
 * Accessible to authenticated admins or callers bearing CRON_SECRET.
 */
export async function POST(req: Request) {
  try {
    if (!hasValidCronSecret(req)) {
      await requireAdmin();
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    const status = message === "Forbidden" ? 403 : 401;
    return NextResponse.json({ error: message }, { status });
  }

  try {
    const summary = await syncAllEventDatesToWindow();
    return NextResponse.json({ success: true, ...summary });
  } catch (err) {
    console.error("Failed to sync event dates:", err);
    return NextResponse.json(
      { error: "Failed to synchronize event dates" },
      { status: 500 }
    );
  }
}
