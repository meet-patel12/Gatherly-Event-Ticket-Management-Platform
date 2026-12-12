import * as dotenv from "dotenv";
import { isDirectExecution } from "./seed-runner";
import { syncAllEventDatesToWindow } from "./sync-event-dates";

async function main() {
  dotenv.config();
  console.log("Synchronizing all event dates to 14 Dec 2026 – 31 Jan 2027...");
  const summary = await syncAllEventDatesToWindow();
  console.log("Event date sync complete:", summary);
  process.exit(0);
}

if (isDirectExecution(import.meta.url)) {
  main().catch((err) => {
    console.error("Failed to synchronize event dates:", err);
    process.exit(1);
  });
}
