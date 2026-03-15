import {
  existsSync,
  mkdirSync,
  copyFileSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");
const BACKUP_DIR = resolve(PROJECT_ROOT, "backups");
const DEFAULT_RETENTION = 10;

const DATA_SOURCES = [
  { src: resolve(PROJECT_ROOT, "data"), label: "data" },
  { src: resolve(PROJECT_ROOT, "dashboard/src/data"), label: "dashboard-data" },
];

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  );
}

function copyJsonFiles(srcDir: string, destDir: string): number {
  if (!existsSync(srcDir)) return 0;
  mkdirSync(destDir, { recursive: true });

  let count = 0;
  for (const file of readdirSync(srcDir)) {
    if (!file.endsWith(".json")) continue;
    copyFileSync(resolve(srcDir, file), resolve(destDir, file));
    count++;
  }
  return count;
}

function pruneOldBackups(retention: number): number {
  if (!existsSync(BACKUP_DIR)) return 0;

  const entries = readdirSync(BACKUP_DIR)
    .map((name) => ({ name, path: resolve(BACKUP_DIR, name) }))
    .filter((e) => statSync(e.path).isDirectory())
    .sort((a, b) => b.name.localeCompare(a.name));

  let removed = 0;
  for (const entry of entries.slice(retention)) {
    rmSync(entry.path, { recursive: true, force: true });
    removed++;
  }
  return removed;
}

export interface BackupResult {
  backupPath: string;
  filesCopied: number;
  oldBackupsRemoved: number;
}

export function createBackup(
  retention: number = DEFAULT_RETENTION,
): BackupResult {
  const ts = timestamp();
  const backupPath = resolve(BACKUP_DIR, ts);
  mkdirSync(backupPath, { recursive: true });

  let filesCopied = 0;
  for (const { src, label } of DATA_SOURCES) {
    filesCopied += copyJsonFiles(src, resolve(backupPath, label));
  }

  const oldBackupsRemoved = pruneOldBackups(retention);

  return { backupPath, filesCopied, oldBackupsRemoved };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]).replace(/\\/g, "/") ===
    resolve(__dirname, "backup-data.ts").replace(/\\/g, "/")
) {
  const retentionEnv = process.env.BACKUP_RETENTION_COUNT;
  const retention = retentionEnv ? parseInt(retentionEnv, 10) : DEFAULT_RETENTION;

  console.log("Creating data backup...");
  const result = createBackup(retention);
  console.log(`  Backup path: ${result.backupPath}`);
  console.log(`  Files copied: ${result.filesCopied}`);
  if (result.oldBackupsRemoved > 0) {
    console.log(`  Old backups pruned: ${result.oldBackupsRemoved}`);
  }
  console.log("Done.");
}
