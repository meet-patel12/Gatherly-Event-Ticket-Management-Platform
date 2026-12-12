import { eq } from "drizzle-orm";
import { db } from "./index";
import { coupons, events } from "./schema";
import {
  EVENT_WINDOW_END,
  EVENT_WINDOW_START,
  clampEventRange,
} from "./event-date-window";
import { buildCoreSampleEvents } from "./seed";
import { buildBookMyShowEvents } from "./bookmyshow-seed";
import { buildSuratEvents } from "./bookmyshow-surat-seed";
import { buildStreamEvents } from "./bookmyshow-stream-seed";
import { buildSuratPlaysEvents } from "./bookmyshow-surat-plays-seed";
import { buildSuratActivitiesEvents } from "./bookmyshow-surat-activities-seed";

export interface SyncEventDatesResult {
  totalEvents: number;
  updatedSeeded: number;
  normalizedCustom: number;
  skippedAlreadyValid: number;
  updatedCoupons: number;
  windowStart: string;
  windowEnd: string;
}

/**
 * Collects every seeded event across all 6 catalog seeders using the given organizer ID.
 */
export function collectAllSeededEvents(
  organizerId = 0
): Array<typeof events.$inferInsert> {
  return [
    ...buildCoreSampleEvents(organizerId),
    ...buildBookMyShowEvents(organizerId),
    ...buildSuratEvents(organizerId),
    ...buildStreamEvents(organizerId),
    ...buildSuratPlaysEvents(organizerId),
    ...buildSuratActivitiesEvents(organizerId),
  ];
}

/**
 * Builds a title -> { startsAt, endsAt } lookup map for all catalog events.
 */
export function buildSeededDateLookup(): Map<string, { startsAt: Date; endsAt: Date }> {
  const map = new Map<string, { startsAt: Date; endsAt: Date }>();
  for (const item of collectAllSeededEvents(0)) {
    map.set(item.title, { startsAt: item.startsAt, endsAt: item.endsAt });
  }
  return map;
}

/**
 * Ensures an optional pre-event timestamp (`earlyBirdCutoff`, `scheduledPublishAt`)
 * sits inside [EVENT_WINDOW_START, startsAt] whenever defined.
 */
export function normalizePreEventTimestamp(
  value: Date | null,
  startsAt: Date
): Date | null {
  if (!value) return null;
  const ms = value.getTime();
  const minMs = EVENT_WINDOW_START.getTime();
  const maxMs = Math.max(minMs, startsAt.getTime());
  if (ms >= minMs && ms <= maxMs) {
    return value;
  }
  const fallbackMs = Math.max(minMs, maxMs - 48 * 60 * 60 * 1000);
  return new Date(Math.min(fallbackMs, maxMs));
}

function sameTimestamp(a: Date | null, b: Date | null): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return a.getTime() === b.getTime();
}

/**
 * Synchronizes every event row in the database so all event dates lie within
 * Dec 14, 2026 – Jan 31, 2027 without seeding demo users or passwords.
 */
export async function syncAllEventDatesToWindow(): Promise<SyncEventDatesResult> {
  const scheduleByTitle = buildSeededDateLookup();
  const existingEvents = await db
    .select({
      id: events.id,
      title: events.title,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      earlyBirdCutoff: events.earlyBirdCutoff,
      scheduledPublishAt: events.scheduledPublishAt,
    })
    .from(events);

  let updatedSeeded = 0;
  let normalizedCustom = 0;
  let skippedAlreadyValid = 0;

  for (const row of existingEvents) {
    const seededTarget = scheduleByTitle.get(row.title);
    const inWindow =
      row.startsAt.getTime() >= EVENT_WINDOW_START.getTime() &&
      row.endsAt.getTime() <= EVENT_WINDOW_END.getTime() &&
      row.endsAt.getTime() > row.startsAt.getTime();

    const targetRange = seededTarget
      ? seededTarget
      : inWindow
        ? { startsAt: row.startsAt, endsAt: row.endsAt }
        : clampEventRange(row.startsAt, row.endsAt);

    const nextEarlyBird = normalizePreEventTimestamp(
      row.earlyBirdCutoff,
      targetRange.startsAt
    );
    const nextPublishAt = normalizePreEventTimestamp(
      row.scheduledPublishAt,
      targetRange.startsAt
    );

    const changed =
      !sameTimestamp(row.startsAt, targetRange.startsAt) ||
      !sameTimestamp(row.endsAt, targetRange.endsAt) ||
      !sameTimestamp(row.earlyBirdCutoff, nextEarlyBird) ||
      !sameTimestamp(row.scheduledPublishAt, nextPublishAt);

    if (!changed) {
      skippedAlreadyValid++;
      continue;
    }

    await db
      .update(events)
      .set({
        startsAt: targetRange.startsAt,
        endsAt: targetRange.endsAt,
        earlyBirdCutoff: nextEarlyBird,
        scheduledPublishAt: nextPublishAt,
      })
      .where(eq(events.id, row.id));

    if (seededTarget) {
      updatedSeeded++;
    } else {
      normalizedCustom++;
    }
  }

  let updatedCoupons = 0;
  const activeCoupons = await db
    .select({
      id: coupons.id,
      validUntil: coupons.validUntil,
      isActive: coupons.isActive,
    })
    .from(coupons);

  for (const coupon of activeCoupons) {
    if (
      coupon.isActive &&
      coupon.validUntil &&
      coupon.validUntil.getTime() < EVENT_WINDOW_START.getTime()
    ) {
      await db
        .update(coupons)
        .set({ validUntil: EVENT_WINDOW_END })
        .where(eq(coupons.id, coupon.id));
      updatedCoupons++;
    }
  }

  return {
    totalEvents: existingEvents.length,
    updatedSeeded,
    normalizedCustom,
    skippedAlreadyValid,
    updatedCoupons,
    windowStart: EVENT_WINDOW_START.toISOString(),
    windowEnd: EVENT_WINDOW_END.toISOString(),
  };
}
