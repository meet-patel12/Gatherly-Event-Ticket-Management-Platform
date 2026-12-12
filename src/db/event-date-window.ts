import { db } from "./index";
import { events } from "./schema";
import { eq } from "drizzle-orm";

/**
 * Canonical upcoming event schedule window:
 * 14 December 2026 00:00 IST through 31 January 2027 23:59 IST (49 days: offsets 0..48).
 */
export const EVENT_WINDOW_START = new Date("2026-12-14T00:00:00+05:30");
export const EVENT_WINDOW_END = new Date("2027-01-31T23:59:00+05:30");
export const EVENT_WINDOW_MAX_DAY_OFFSET = 48;

const IST_OFFSET_MS = 330 * 60 * 1000;

/**
 * Build a deterministic Date inside [2026-12-14, 2027-01-31] using IST wall-clock hours.
 */
export function windowDate(dayOffset: number, hour = 10, minute = 0): Date {
  const clampedDay = Math.max(0, Math.min(EVENT_WINDOW_MAX_DAY_OFFSET, Math.round(dayOffset)));
  const utcMs = Date.UTC(2026, 11, 14 + clampedDay, hour, minute, 0, 0) - IST_OFFSET_MS;
  const clampedMs = Math.max(
    EVENT_WINDOW_START.getTime(),
    Math.min(EVENT_WINDOW_END.getTime(), utcMs)
  );
  return new Date(clampedMs);
}

/**
 * Clamp an event start/end pair strictly into [EVENT_WINDOW_START, EVENT_WINDOW_END].
 */
export function clampEventRange(
  startsAt: Date,
  endsAt: Date
): { startsAt: Date; endsAt: Date } {
  const startMs = Math.max(
    EVENT_WINDOW_START.getTime(),
    Math.min(EVENT_WINDOW_END.getTime() - 60 * 60 * 1000, startsAt.getTime())
  );
  const rawEndMs = Math.max(startMs + 60 * 60 * 1000, endsAt.getTime());
  const endMs = Math.min(EVENT_WINDOW_END.getTime(), rawEndMs);
  return {
    startsAt: new Date(startMs),
    endsAt: new Date(endMs),
  };
}

/**
 * Upsert an event by title so re-running seeders refreshes startsAt/endsAt
 * rather than leaving stale historical dates in the database.
 */
export async function upsertSeedEvent(
  item: typeof events.$inferInsert
): Promise<"added" | "updated"> {
  const { startsAt, endsAt } = clampEventRange(
    new Date(item.startsAt),
    new Date(item.endsAt)
  );
  const existing = await db.query.events.findFirst({
    where: eq(events.title, item.title),
  });

  if (!existing) {
    await db.insert(events).values({ ...item, startsAt, endsAt });
    return "added";
  }

  await db
    .update(events)
    .set({ startsAt, endsAt })
    .where(eq(events.id, existing.id));
  return "updated";
}
