import {
  writeFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
} from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { inflateRaw } from "node:zlib";
import { promisify } from "node:util";

const inflate = promisify(inflateRaw);
import { scenarioQueries } from "./scenario-queries.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, "../dashboard/src/data/signals.json");
const GEO_OUTPUT_PATH = resolve(
  __dirname,
  "../dashboard/src/data/gdelt-geo.json",
);
const CACHE_DIR = resolve(__dirname, "../.gdelt-cache");

const GDELT_V2_BASE = "http://data.gdeltproject.org/gdeltv2";
const WINDOW_DAYS = 14;
const RECENT_DAYS = 3;

type SignalLevel = "baseline" | "elevated" | "high" | "critical";

interface SignalHeadline {
  title: string;
  url: string;
  date: string;
  domain: string;
}

interface ScenarioSignal {
  scenarioId: string;
  signalLevel: SignalLevel;
  volumeAnomaly: number;
  articleCount14d: number;
  articleCountRecent: number;
  topHeadlines: SignalHeadline[];
  fetchedAt: string;
}

interface MatchedArticle {
  url: string;
  domain: string;
  date: string;
}

interface GeoPoint {
  lat: number;
  lng: number;
  name: string;
  count: number;
  articles: { title: string; url: string; date: string; domain: string; image: string | null }[];
}

function classifyLevel(anomaly: number): SignalLevel {
  if (anomaly >= 5.0) return "critical";
  if (anomaly >= 3.0) return "high";
  if (anomaly >= 1.5) return "elevated";
  return "baseline";
}

function gkgFileTimestamps(windowDays: number): string[] {
  const stamps: string[] = [];
  const now = Date.now();
  const msPerHour = 3_600_000;
  const totalHours = windowDays * 24;

  for (let h = 0; h < totalHours; h++) {
    const d = new Date(now - h * msPerHour);
    d.setMinutes(0, 0, 0);
    const ts =
      d.getUTCFullYear().toString() +
      String(d.getUTCMonth() + 1).padStart(2, "0") +
      String(d.getUTCDate()).padStart(2, "0") +
      String(d.getUTCHours()).padStart(2, "0") +
      "0000";
    stamps.push(ts);
  }
  return stamps;
}

function gkgUrl(ts: string): string {
  return `${GDELT_V2_BASE}/${ts}.gkg.csv.zip`;
}

function cachePath(ts: string): string {
  return resolve(CACHE_DIR, `${ts}.gkg.csv`);
}

async function downloadAndExtract(
  url: string,
  dest: string,
): Promise<boolean> {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;

    const buf = Buffer.from(await res.arrayBuffer());

    if (buf[0] !== 0x50 || buf[1] !== 0x4b) return false;

    const compMethod = buf.readUInt16LE(8);
    const compSize = buf.readUInt32LE(18);
    const fnLen = buf.readUInt16LE(26);
    const extraLen = buf.readUInt16LE(28);
    const dataOffset = 30 + fnLen + extraLen;

    let csv: Buffer;
    if (compMethod === 0) {
      csv = buf.subarray(dataOffset, dataOffset + compSize);
    } else {
      csv = await inflate(buf.subarray(dataOffset, dataOffset + compSize));
    }

    writeFileSync(dest, csv);
    return true;
  } catch {
    return false;
  }
}

/**
 * GKG v2 tab-separated columns:
 *   3 = V2SourceCommonName (domain)
 *   4 = V2DocumentIdentifier (URL)
 *   9 = V1Locations (semicolon-separated, #-delimited fields)
 *       Format: LocType#FullName#CountryCode#ADM1Code#Lat#Lng#FeatureID
 */
const COL_DOMAIN = 3;
const COL_URL = 4;
const COL_LOCATIONS = 9;

interface ParsedLocation {
  name: string;
  lat: number;
  lng: number;
}

function parseLocations(raw: string): ParsedLocation[] {
  if (!raw) return [];
  const results: ParsedLocation[] = [];
  for (const block of raw.split(";")) {
    const fields = block.split("#");
    if (fields.length < 6) continue;
    const lat = parseFloat(fields[4]);
    const lng = parseFloat(fields[5]);
    if (!isFinite(lat) || !isFinite(lng) || (lat === 0 && lng === 0)) continue;
    results.push({ name: fields[1], lat, lng });
  }
  return results;
}

interface DayBucket {
  dateStr: string;
  counts: Map<string, number>;
  articles: Map<string, MatchedArticle[]>;
  /** locationKey ("lat,lng") → { name, lat, lng, count, articleUrls } */
  geoPoints: Map<string, Map<string, { name: string; lat: number; lng: number; count: number; articles: MatchedArticle[] }>>;
}

async function processFile(
  filePath: string,
  dateStr: string,
  bucket: DayBucket,
): Promise<void> {
  const rl = createInterface({
    input: createReadStream(filePath, { encoding: "utf-8" }),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const lineLower = line.toLowerCase();

    for (const sq of scenarioQueries) {
      if (!sq.keywords.some((kw) => lineLower.includes(kw))) continue;

      const cols = line.split("\t");
      const url = cols[COL_URL] ?? "";
      const domain = cols[COL_DOMAIN] ?? "";

      bucket.counts.set(
        sq.scenarioId,
        (bucket.counts.get(sq.scenarioId) ?? 0) + 1,
      );

      const existing = bucket.articles.get(sq.scenarioId) ?? [];
      if (existing.length < 5) {
        existing.push({ url, domain, date: dateStr });
        bucket.articles.set(sq.scenarioId, existing);
      }

      const locations = parseLocations(cols[COL_LOCATIONS] ?? "");
      if (locations.length > 0) {
        if (!bucket.geoPoints.has(sq.scenarioId)) {
          bucket.geoPoints.set(sq.scenarioId, new Map());
        }
        const scenarioGeo = bucket.geoPoints.get(sq.scenarioId)!;
        for (const loc of locations) {
          const key = `${loc.lat.toFixed(2)},${loc.lng.toFixed(2)}`;
          const entry = scenarioGeo.get(key);
          if (entry) {
            entry.count++;
            if (entry.articles.length < 3) {
              entry.articles.push({ url, domain, date: dateStr });
            }
          } else {
            scenarioGeo.set(key, {
              name: loc.name,
              lat: loc.lat,
              lng: loc.lng,
              count: 1,
              articles: [{ url, domain, date: dateStr }],
            });
          }
        }
      }
    }
  }
}

function dateBucket(ts: string): string {
  return `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
}

function recentCutoff(): string {
  const d = new Date(Date.now() - RECENT_DAYS * 86_400_000);
  return d.toISOString().slice(0, 10);
}

const SCENARIO_LABELS: Record<string, string> = {
  hormuz_closure: "Strait of Hormuz Closure",
  malacca_disruption: "Strait of Malacca Disruption",
  russian_sanctions_enforcement: "Full Russian Oil Sanctions",
  abqaiq_attack: "Saudi Abqaiq-Scale Attack",
  red_sea_blockade: "Red Sea Blockade",
  iran_shutdown: "Iranian Nuclear Crisis",
  suez_closure: "Suez Canal Closure",
  venezuelan_collapse: "Venezuelan Collapse",
  general_oil_disruption: "General Oil Supply Disruption",
};

async function main() {
  const startTime = Date.now();
  const now = new Date().toISOString();

  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });

  const timestamps = gkgFileTimestamps(WINDOW_DAYS);
  console.log(
    `Fetching GDELT GKG bulk data: ${timestamps.length} hourly files over ${WINDOW_DAYS} days`,
  );
  console.log(`  Cache: ${CACHE_DIR}\n`);

  const buckets = new Map<string, DayBucket>();

  let downloaded = 0;
  let cached = 0;
  let failed = 0;

  for (const ts of timestamps) {
    const dest = cachePath(ts);
    const dateStr = dateBucket(ts);

    if (!buckets.has(dateStr)) {
      buckets.set(dateStr, {
        dateStr,
        counts: new Map(),
        articles: new Map(),
        geoPoints: new Map(),
      });
    }
    const bucket = buckets.get(dateStr)!;

    if (existsSync(dest)) {
      cached++;
    } else {
      const url = gkgUrl(ts);
      const ok = await downloadAndExtract(url, dest);
      if (!ok) {
        failed++;
        continue;
      }
      downloaded++;
    }

    await processFile(dest, dateStr, bucket);

    const total = downloaded + cached;
    if (total % 24 === 0 || total === timestamps.length) {
      process.stdout.write(
        `\r  Progress: ${total}/${timestamps.length} files (${downloaded} downloaded, ${cached} cached, ${failed} failed)`,
      );
    }
  }
  console.log("\n");

  // --- Build signals.json ---

  const cutoff = recentCutoff();

  const signals: ScenarioSignal[] = scenarioQueries.map((sq) => {
    let totalCount = 0;
    let recentCount = 0;
    const allArticles: MatchedArticle[] = [];
    const dailyCounts: number[] = [];
    const recentDailyCounts: number[] = [];

    for (const [dateStr, bucket] of buckets) {
      const dayCount = bucket.counts.get(sq.scenarioId) ?? 0;
      totalCount += dayCount;
      dailyCounts.push(dayCount);

      if (dateStr >= cutoff) {
        recentCount += dayCount;
        recentDailyCounts.push(dayCount);
      }

      const arts = bucket.articles.get(sq.scenarioId) ?? [];
      allArticles.push(...arts);
    }

    const avgDaily =
      dailyCounts.length > 0
        ? dailyCounts.reduce((a, b) => a + b, 0) / dailyCounts.length
        : 0;
    const avgRecent =
      recentDailyCounts.length > 0
        ? recentDailyCounts.reduce((a, b) => a + b, 0) /
          recentDailyCounts.length
        : 0;
    const volumeAnomaly = avgDaily > 0 ? avgRecent / avgDaily : 0;

    const topHeadlines: SignalHeadline[] = allArticles.slice(-3).map((a) => ({
      title: a.url.split("/").pop()?.replace(/-/g, " ").slice(0, 120) ?? "",
      url: a.url,
      date: a.date,
      domain: a.domain,
    }));

    return {
      scenarioId: sq.scenarioId,
      signalLevel: classifyLevel(volumeAnomaly),
      volumeAnomaly: Math.round(volumeAnomaly * 10) / 10,
      articleCount14d: totalCount,
      articleCountRecent: recentCount,
      topHeadlines,
      fetchedAt: now,
    };
  });

  const signalsOutput = {
    metadata: {
      fetchedAt: now,
      source: "GDELT GKG v2 Bulk",
      windowDays: WINDOW_DAYS,
    },
    signals,
  };

  writeFileSync(OUTPUT_PATH, JSON.stringify(signalsOutput, null, 2) + "\n");
  console.log(`✓ Wrote ${OUTPUT_PATH}`);

  console.log("Signals:");
  for (const s of signals) {
    console.log(
      `  ${s.scenarioId}: ${s.signalLevel} (${s.volumeAnomaly}x, ${s.articleCount14d} articles)`,
    );
  }

  // --- Build gdelt-geo.json from GKG location data ---

  const geoLayers = scenarioQueries.map((sq) => {
    const merged = new Map<string, { name: string; lat: number; lng: number; count: number; articles: MatchedArticle[] }>();

    for (const bucket of buckets.values()) {
      const scenarioGeo = bucket.geoPoints.get(sq.scenarioId);
      if (!scenarioGeo) continue;

      for (const [key, entry] of scenarioGeo) {
        const existing = merged.get(key);
        if (existing) {
          existing.count += entry.count;
          for (const a of entry.articles) {
            if (existing.articles.length < 5) existing.articles.push(a);
          }
        } else {
          merged.set(key, { ...entry, articles: [...entry.articles] });
        }
      }
    }

    const points: GeoPoint[] = [...merged.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 250)
      .map((p) => ({
        lat: p.lat,
        lng: p.lng,
        name: p.name,
        count: p.count,
        articles: p.articles.map((a) => ({
          title: a.url.split("/").pop()?.replace(/-/g, " ").slice(0, 120) ?? "",
          url: a.url,
          date: a.date,
          domain: a.domain,
          image: null,
        })),
      }));

    const queryStr = sq.keywords.map((kw) => `"${kw}"`).join(" OR ");

    return {
      queryId: sq.scenarioId,
      queryLabel: SCENARIO_LABELS[sq.scenarioId] ?? sq.scenarioId,
      query: queryStr,
      pointCount: points.length,
      points,
    };
  });

  const geoOutput = {
    metadata: {
      fetchedAt: now,
      source: "GDELT GKG v2 Bulk",
      windowDays: WINDOW_DAYS,
      queries: geoLayers.length,
    },
    layers: geoLayers,
  };

  writeFileSync(GEO_OUTPUT_PATH, JSON.stringify(geoOutput, null, 2) + "\n");
  console.log(`✓ Wrote ${GEO_OUTPUT_PATH}`);

  const totalGeoPoints = geoLayers.reduce((s, l) => s + l.pointCount, 0);
  console.log(`  ${totalGeoPoints} total geo points across ${geoLayers.length} layers`);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);
  console.log(`\nDone in ${elapsed}s`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
