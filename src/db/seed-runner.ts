import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { events, users } from "./schema";
import { upsertSeedEvent } from "./event-date-window";

/**
 * Returns true when the current module is being executed directly via CLI
 * (rather than imported by another module or test).
 */
export function isDirectExecution(importMetaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  const current = path.resolve(fileURLToPath(importMetaUrl));
  const invoked = path.resolve(entry);
  return process.platform === "win32"
    ? current.toLowerCase() === invoked.toLowerCase()
    : current === invoked;
}

/**
 * Finds or creates the demo organizer account used by CLI seed scripts.
 */
export async function ensureDemoOrganizer(): Promise<number> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run demo seed script in production.");
  }

  const existingOrganizer = await db.query.users.findFirst({
    where: eq(users.email, "organizer@demo.com"),
  });

  if (existingOrganizer) {
    return existingOrganizer.id;
  }

  const seedSecret =
    process.env.DEMO_SEED_PASSWORD || crypto.randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(seedSecret, 12);

  const [inserted] = await db
    .insert(users)
    .values({
      name: "Demo Organizer",
      email: "organizer@demo.com",
      passwordHash,
      role: "organizer",
    })
    .returning();

  return inserted.id;
}

/**
 * Upserts a list of seeded events using `upsertSeedEvent` and logs the summary.
 */
export async function upsertSeedEventsList(
  seedLabel: string,
  eventList: Array<typeof events.$inferInsert>
): Promise<{ added: number; updated: number }> {
  let added = 0;
  let updated = 0;

  for (const item of eventList) {
    const status = await upsertSeedEvent(item);
    if (status === "added") {
      console.log(`Added [${item.category}]: ${item.title}`);
      added++;
    } else {
      console.log(`Updated dates [${item.category}]: ${item.title}`);
      updated++;
    }
  }

  console.log(`\n${seedLabel} complete! Added: ${added}, Updated: ${updated}`);
  return { added, updated };
}
