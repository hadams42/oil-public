import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import cron from "node-cron";
import { updateLikelihoods } from "./update-likelihoods.js";
import { createBackup } from "./backup-data.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");

config({ path: resolve(PROJECT_ROOT, ".env") });

const DEFAULT_CRON = "0 */6 * * *";
const schedule = process.env.UPDATE_CRON ?? DEFAULT_CRON;

function ts(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

async function runCycle(): Promise<void> {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`[${ts()}] Scheduled update cycle starting`);
  console.log("=".repeat(60));

  try {
    const backup = createBackup();
    console.log(
      `Backup created: ${backup.backupPath} (${backup.filesCopied} files)`,
    );
  } catch (err) {
    console.error("Backup failed:", err);
  }

  try {
    await updateLikelihoods();
  } catch (err) {
    console.error("Likelihood update failed:", err);
  }

  console.log(`[${ts()}] Cycle complete`);
}

if (!cron.validate(schedule)) {
  console.error(`Invalid cron expression: "${schedule}"`);
  process.exit(1);
}

console.log(`Scheduler started (${ts()})`);
console.log(`  Schedule: ${schedule}`);
console.log(`  Next run will execute: backup -> update-likelihoods`);
console.log(`  Press Ctrl+C to stop\n`);

if (process.argv.includes("--run-now")) {
  runCycle().then(() => {
    console.log("\nScheduler now waiting for next cron tick...");
  });
}

cron.schedule(schedule, () => {
  runCycle().catch((err) => console.error("Cycle error:", err));
});
