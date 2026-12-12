import test from "node:test";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();

test("All 6 seeders schedule 108 events strictly between 14 Dec 2026 and 31 Jan 2027", () => {
  const inlineScript = `
    import assert from "node:assert/strict";
    import {
      EVENT_WINDOW_START,
      EVENT_WINDOW_END,
      windowDate,
      clampEventRange,
    } from "./src/db/event-date-window";
    import { buildCoreSampleEvents } from "./src/db/seed";
    import { buildBookMyShowEvents } from "./src/db/bookmyshow-seed";
    import { buildSuratEvents } from "./src/db/bookmyshow-surat-seed";
    import { buildStreamEvents } from "./src/db/bookmyshow-stream-seed";
    import { buildSuratPlaysEvents } from "./src/db/bookmyshow-surat-plays-seed";
    import { buildSuratActivitiesEvents } from "./src/db/bookmyshow-surat-activities-seed";
    import {
      collectAllSeededEvents,
      normalizePreEventTimestamp,
    } from "./src/db/sync-event-dates";

    const decEnd = new Date("2026-12-31T23:59:59+05:30");
    const janStart = new Date("2027-01-01T00:00:00+05:30");

    const perSeeder = [
      { name: "core", events: buildCoreSampleEvents(1) },
      { name: "bms", events: buildBookMyShowEvents(1) },
      { name: "surat", events: buildSuratEvents(1) },
      { name: "stream", events: buildStreamEvents(1) },
      { name: "plays", events: buildSuratPlaysEvents(1) },
      { name: "activities", events: buildSuratActivitiesEvents(1) },
    ];

    assert.deepEqual(
      perSeeder.map((s) => s.events.length),
      [14, 33, 24, 20, 7, 10]
    );

    const allEvents = collectAllSeededEvents(1);
    assert.equal(allEvents.length, 108);

    const seenTitles = new Set();
    let decCount = 0;
    let janCount = 0;

    for (const ev of allEvents) {
      assert.equal(seenTitles.has(ev.title), false, "Duplicate seeded title: " + ev.title);
      seenTitles.add(ev.title);

      assert.ok(ev.startsAt instanceof Date && !Number.isNaN(ev.startsAt.getTime()));
      assert.ok(ev.endsAt instanceof Date && !Number.isNaN(ev.endsAt.getTime()));

      assert.ok(
        ev.startsAt.getTime() >= EVENT_WINDOW_START.getTime(),
        ev.title + " starts before Dec 14, 2026: " + ev.startsAt.toISOString()
      );
      assert.ok(
        ev.endsAt.getTime() <= EVENT_WINDOW_END.getTime(),
        ev.title + " ends after Jan 31, 2027: " + ev.endsAt.toISOString()
      );
      assert.ok(
        ev.endsAt.getTime() > ev.startsAt.getTime(),
        ev.title + " endsAt must be after startsAt"
      );

      if (ev.title.includes("2026")) {
        assert.ok(
          ev.startsAt.getTime() <= decEnd.getTime() && ev.endsAt.getTime() <= decEnd.getTime(),
          "2026-titled event must sit in Dec 2026: " + ev.title
        );
      }

      if (ev.title.includes("2027")) {
        assert.ok(
          ev.startsAt.getTime() >= janStart.getTime() && ev.endsAt.getTime() <= EVENT_WINDOW_END.getTime(),
          "2027-titled event must sit in Jan 2027: " + ev.title
        );
      }

      if (ev.startsAt.getTime() < janStart.getTime()) {
        decCount++;
      } else {
        janCount++;
      }
    }

    // Both Dec 2026 and Jan 2027 should be populated across the catalog
    assert.ok(decCount >= 40, "Expected >= 40 Dec 2026 events, got " + decCount);
    assert.ok(janCount >= 15, "Expected >= 15 Jan 2027 events, got " + janCount);

    // windowDate guard checks (clamped safely within the Dec 14, 2026 - Jan 31, 2027 window)
    assert.equal(windowDate(0, 0, 0).getTime(), EVENT_WINDOW_START.getTime());
    assert.equal(windowDate(48, 23, 59).getTime(), EVENT_WINDOW_END.getTime());
    assert.ok(windowDate(-1, 0, 0).getTime() >= EVENT_WINDOW_START.getTime());
    assert.ok(windowDate(-1, 0, 0).getTime() <= EVENT_WINDOW_END.getTime());
    assert.ok(windowDate(49, 23, 59).getTime() >= EVENT_WINDOW_START.getTime());
    assert.ok(windowDate(49, 23, 59).getTime() <= EVENT_WINDOW_END.getTime());

    // clampEventRange bounds checks
    const pastClamped = clampEventRange(
      new Date("2026-11-10T18:00:00+05:30"),
      new Date("2026-11-10T21:00:00+05:30")
    );
    assert.ok(pastClamped.startsAt.getTime() >= EVENT_WINDOW_START.getTime());
    assert.ok(pastClamped.endsAt.getTime() <= EVENT_WINDOW_END.getTime());
    assert.ok(pastClamped.endsAt.getTime() > pastClamped.startsAt.getTime());

    const futureClamped = clampEventRange(
      new Date("2027-04-01T10:00:00+05:30"),
      new Date("2027-06-01T22:00:00+05:30")
    );
    assert.ok(futureClamped.startsAt.getTime() >= EVENT_WINDOW_START.getTime());
    assert.ok(futureClamped.endsAt.getTime() <= EVENT_WINDOW_END.getTime());
    assert.ok(futureClamped.endsAt.getTime() > futureClamped.startsAt.getTime());

    // normalizePreEventTimestamp checks
    assert.equal(normalizePreEventTimestamp(null, EVENT_WINDOW_START), null);
    const janEventStart = windowDate(25, 19, 0);
    const earlyBird = normalizePreEventTimestamp(
      new Date("2026-11-01T10:00:00+05:30"),
      janEventStart
    );
    assert.ok(earlyBird && earlyBird.getTime() >= EVENT_WINDOW_START.getTime());
    assert.ok(earlyBird && earlyBird.getTime() <= janEventStart.getTime());
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        NODE_ENV: "production",
        DATABASE_URL: process.env.DATABASE_URL || "postgresql://127.0.0.1:5432/test",
      },
      stdio: "pipe",
    }
  );
});
