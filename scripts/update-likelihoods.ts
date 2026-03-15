import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import OpenAI from "openai";
import { createBackup } from "./backup-data.js";
import { scenarioQueries } from "./scenario-queries.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");

config({ path: resolve(PROJECT_ROOT, ".env") });

const SCENARIOS_PATH = resolve(PROJECT_ROOT, "data/scenarios.json");
const SCENARIOS_DASH_PATH = resolve(
  PROJECT_ROOT,
  "dashboard/src/data/scenarios.json",
);
const RISK_METRICS_PATH = resolve(PROJECT_ROOT, "data/risk_metrics.json");
const RISK_METRICS_DASH_PATH = resolve(
  PROJECT_ROOT,
  "dashboard/src/data/risk_metrics.json",
);

const DRY_RUN = process.argv.includes("--dry-run");
const VERBOSE = process.argv.includes("--verbose");

type LikelihoodTier = "Low" | "Moderate" | "High" | "Active";

interface LLMAssessment {
  likelihood_tier: LikelihoodTier;
  likelihood_rationale: string;
}

interface NewsResult {
  title: string;
  snippet: string;
  url: string;
}

// ---------------------------------------------------------------------------
// Minimal XML helpers (no external dependency)
// ---------------------------------------------------------------------------

function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`);
  const m = xml.match(re);
  if (!m) return "";
  return m[1]
    .replace(/<!\[CDATA\[/g, "")
    .replace(/\]\]>/g, "")
    .trim();
}

function extractItems(xml: string): string[] {
  const items: string[] = [];
  const re = /<item[\s>]([\s\S]*?)<\/item>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) items.push(m[1]);
  return items;
}

function relevanceScore(text: string, keywords: string[]): number {
  const lower = text.toLowerCase();
  return keywords.reduce((n, kw) => n + (lower.includes(kw.toLowerCase()) ? 1 : 0), 0);
}

// ---------------------------------------------------------------------------
// RSS feed sources (no API key required)
// ---------------------------------------------------------------------------

const RSS_FEEDS = {
  aljazeera: "https://www.aljazeera.com/xml/rss/all.xml",
  bbc: "https://feeds.bbci.co.uk/news/world/rss.xml",
} as const;

async function fetchRssFeed(
  feedUrl: string,
  label: string,
  keywords: string[],
  maxResults: number,
): Promise<NewsResult[]> {
  try {
    const res = await fetch(feedUrl, {
      headers: { "User-Agent": "OilDashboard/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      if (VERBOSE) console.warn(`  ${label} RSS fetch failed (${res.status})`);
      return [];
    }
    const xml = await res.text();
    const items = extractItems(xml);

    const scored = items
      .map((raw) => {
        const title = extractTag(raw, "title");
        const snippet = extractTag(raw, "description");
        const url = extractTag(raw, "link");
        const combined = `${title} ${snippet}`;
        return { title, snippet, url, score: relevanceScore(combined, keywords) };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults);

    return scored.map(({ title, snippet, url }) => ({ title, snippet, url }));
  } catch (err) {
    if (VERBOSE) console.warn(`  ${label} RSS error:`, err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Google News RSS (keyword search, no API key)
// ---------------------------------------------------------------------------

async function searchGoogleNewsRss(query: string): Promise<NewsResult[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "OilDashboard/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      if (VERBOSE) console.warn(`  Google News RSS failed (${res.status})`);
      return [];
    }
    const xml = await res.text();
    return extractItems(xml).slice(0, 8).map((raw) => ({
      title: extractTag(raw, "title"),
      snippet: extractTag(raw, "description") || extractTag(raw, "title"),
      url: extractTag(raw, "link"),
    }));
  } catch (err) {
    if (VERBOSE) console.warn("  Google News RSS error:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Google Custom Search API (optional, needs API key)
// ---------------------------------------------------------------------------

async function searchGoogleCse(query: string): Promise<NewsResult[]> {
  const key = process.env.GOOGLE_CSE_API_KEY;
  const cx = process.env.GOOGLE_CSE_CX;
  if (!key || !cx) return [];

  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", key);
  url.searchParams.set("cx", cx);
  url.searchParams.set("q", query);
  url.searchParams.set("num", "8");
  url.searchParams.set("dateRestrict", "w1");
  url.searchParams.set("sort", "date");

  const res = await fetch(url.toString());
  if (!res.ok) {
    console.error(`  Google CSE failed (${res.status}): ${await res.text()}`);
    return [];
  }

  const data = (await res.json()) as {
    items?: { title: string; snippet: string; link: string }[];
  };
  return (data.items ?? []).map((r) => ({
    title: r.title,
    snippet: r.snippet,
    url: r.link,
  }));
}

// ---------------------------------------------------------------------------
// Aggregated search across all sources
// ---------------------------------------------------------------------------

async function searchWeb(
  query: string,
  keywords: string[],
): Promise<NewsResult[]> {
  const sources = await Promise.allSettled([
    searchGoogleNewsRss(query),
    fetchRssFeed(RSS_FEEDS.aljazeera, "Al Jazeera", keywords, 5),
    fetchRssFeed(RSS_FEEDS.bbc, "BBC", keywords, 5),
    searchGoogleCse(query),
  ]);

  const labels = ["Google News", "Al Jazeera", "BBC", "Google CSE"];
  const all: NewsResult[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < sources.length; i++) {
    const result = sources[i];
    const items =
      result.status === "fulfilled" ? result.value : [];
    if (VERBOSE)
      console.log(`    ${labels[i]}: ${items.length} result(s)`);
    for (const item of items) {
      const key = item.title.toLowerCase().slice(0, 80);
      if (!seen.has(key)) {
        seen.add(key);
        all.push(item);
      }
    }
  }

  return all.slice(0, 15);
}

// ---------------------------------------------------------------------------
// LLM assessment
// ---------------------------------------------------------------------------

function buildPrompt(
  scenario: {
    name: string;
    description: string;
    historical_precedent: string;
    likelihood_tier: string;
  },
  newsResults: NewsResult[],
): string {
  const newsBlock =
    newsResults.length > 0
      ? newsResults
          .map(
            (r, i) =>
              `${i + 1}. "${r.title}"\n   ${r.snippet}\n   ${r.url}`,
          )
          .join("\n")
      : "(No recent news articles found)";

  return `You are a geopolitical risk analyst specializing in oil supply disruptions.

SCENARIO: ${scenario.name}
DESCRIPTION: ${scenario.description}
HISTORICAL PRECEDENT: ${scenario.historical_precedent}
PREVIOUS ASSESSMENT: ${scenario.likelihood_tier}

RECENT NEWS (past week):
${newsBlock}

Based on the recent news and your knowledge of current world events, assess the likelihood of this scenario occurring or being active right now.

Respond with ONLY a JSON object (no markdown, no code fences):
{
  "likelihood_tier": "<one of: Low, Moderate, High, Active>",
  "likelihood_rationale": "<1-2 sentence explanation citing specific recent events>"
}

Tier definitions:
- "Low": < 5% probability in next 12 months, no significant recent triggers
- "Moderate": 5-20% probability in next 12 months, some concerning signals
- "High": > 20% probability in next 12 months, active tensions or escalation
- "Active": Scenario is currently unfolding or partially materialized`;
}

async function assessScenario(
  openai: OpenAI,
  scenario: {
    name: string;
    description: string;
    historical_precedent: string;
    likelihood_tier: string;
  },
  newsResults: NewsResult[],
): Promise<LLMAssessment | null> {
  const prompt = buildPrompt(scenario, newsResults);

  if (VERBOSE) {
    console.log(`\n--- LLM Prompt for ${scenario.name} ---`);
    console.log(prompt);
    console.log("---\n");
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 300,
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as LLMAssessment;

    const validTiers: LikelihoodTier[] = [
      "Low",
      "Moderate",
      "High",
      "Active",
    ];
    if (!validTiers.includes(parsed.likelihood_tier)) {
      console.warn(
        `  Invalid tier "${parsed.likelihood_tier}" for ${scenario.name}, keeping existing`,
      );
      return null;
    }

    return parsed;
  } catch (err) {
    console.error(`  LLM assessment failed for ${scenario.name}:`, err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export async function updateLikelihoods(): Promise<void> {
  const startTime = Date.now();
  const now = new Date().toISOString();

  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  if (!hasOpenAI && !DRY_RUN) {
    console.error("OPENAI_API_KEY is required. Set it in .env");
    process.exit(1);
  }
  if (!hasOpenAI) {
    console.warn("No OPENAI_API_KEY set -- LLM calls will be skipped.\n");
  }

  const openai = hasOpenAI
    ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    : (null as unknown as OpenAI);

  const scenariosData = JSON.parse(readFileSync(SCENARIOS_PATH, "utf-8"));
  const scenarios: Array<{
    id: string;
    name: string;
    description: string;
    historical_precedent: string;
    likelihood_tier: string;
    [key: string]: unknown;
  }> = scenariosData.scenarios;

  const keywordMap = new Map(
    scenarioQueries.map((sq) => [sq.scenarioId, sq.keywords]),
  );

  console.log(
    `Updating likelihood assessments for ${scenarios.length} scenarios...`,
  );
  if (DRY_RUN) console.log("  (DRY RUN -- no files will be written)\n");

  const changes: { id: string; name: string; old: string; new_: string }[] = [];

  for (const scenario of scenarios) {
    const keywords = keywordMap.get(scenario.id) ?? [];
    const searchQuery = `${scenario.name} ${keywords.slice(0, 2).join(" ")} oil 2026`;

    console.log(`\n[${scenario.id}] ${scenario.name}`);
    console.log(`  Search: "${searchQuery}"`);

    const newsResults = await searchWeb(searchQuery, keywords);
    console.log(`  Found ${newsResults.length} news articles`);

    if (VERBOSE && newsResults.length > 0) {
      for (const r of newsResults.slice(0, 3)) {
        console.log(`    - ${r.title}`);
      }
    }

    const assessment = hasOpenAI
      ? await assessScenario(openai, scenario, newsResults)
      : null;

    if (assessment) {
      const oldTier = scenario.likelihood_tier;
      const newTier = assessment.likelihood_tier;
      const changed = oldTier !== newTier;

      console.log(
        `  Assessment: ${newTier}${changed ? ` (was ${oldTier})` : " (unchanged)"}`,
      );
      console.log(`  Rationale: ${assessment.likelihood_rationale}`);

      scenario.likelihood_tier = newTier;
      (scenario as Record<string, unknown>).likelihood_rationale =
        assessment.likelihood_rationale;
      (scenario as Record<string, unknown>).likelihood_updated_at = now;

      if (changed) {
        changes.push({
          id: scenario.id,
          name: scenario.name,
          old: oldTier,
          new_: newTier,
        });
      }
    } else {
      console.log("  Assessment: skipped (error or no API key)");
    }
  }

  // Update the metadata to include the Active tier
  scenariosData.metadata.likelihood_tiers = {
    Low: "< 5% probability in next 12 months",
    Moderate: "5-20% probability in next 12 months",
    High: "> 20% probability in next 12 months",
    Active: "Scenario is currently unfolding or partially materialized",
  };

  if (!DRY_RUN) {
    const retention = process.env.BACKUP_RETENTION_COUNT
      ? parseInt(process.env.BACKUP_RETENTION_COUNT, 10)
      : 10;
    console.log("\nBacking up data files...");
    const backup = createBackup(retention);
    console.log(`  Backup: ${backup.backupPath} (${backup.filesCopied} files)`);

    const jsonStr = JSON.stringify(scenariosData, null, 2) + "\n";
    writeFileSync(SCENARIOS_PATH, jsonStr);
    writeFileSync(SCENARIOS_DASH_PATH, jsonStr);
    console.log("  Wrote scenarios.json (data/ + dashboard/src/data/)");

    updateRiskMetrics(scenarios, now);
  }

  // Summary
  console.log("\n--- Summary ---");
  if (changes.length === 0) {
    console.log("No likelihood tiers changed.");
  } else {
    console.log(`${changes.length} scenario(s) updated:`);
    for (const c of changes) {
      console.log(`  ${c.name}: ${c.old} -> ${c.new_}`);
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\nDone in ${elapsed}s`);
}

function updateRiskMetrics(
  scenarios: Array<{
    id: string;
    likelihood_tier: string;
    [key: string]: unknown;
  }>,
  now: string,
): void {
  if (!existsSync(RISK_METRICS_PATH)) return;

  const metrics = JSON.parse(readFileSync(RISK_METRICS_PATH, "utf-8"));
  const perScenario = metrics.per_scenario;
  if (!perScenario) return;

  for (const sc of scenarios) {
    if (perScenario[sc.id]) {
      perScenario[sc.id].likelihood_tier = sc.likelihood_tier;
      perScenario[sc.id].likelihood_rationale = sc.likelihood_rationale;
      perScenario[sc.id].likelihood_updated_at = now;
    }
  }

  const jsonStr = JSON.stringify(metrics, null, 2) + "\n";
  writeFileSync(RISK_METRICS_PATH, jsonStr);
  writeFileSync(RISK_METRICS_DASH_PATH, jsonStr);
  console.log("  Wrote risk_metrics.json (data/ + dashboard/src/data/)");
}

// Run directly
if (
  process.argv[1] &&
  resolve(process.argv[1]).replace(/\\/g, "/") ===
    resolve(__dirname, "update-likelihoods.ts").replace(/\\/g, "/")
) {
  updateLikelihoods().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
}
