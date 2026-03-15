import type {
  AlignmentCategory,
  AlignmentEntry,
  Consumer,
  Producer,
  RiskMetrics,
  TradeMatrix,
} from "@/types";
import type { GraphEdge, GraphNode } from "reagraph";
import { ALIGNMENT_COLORS, HHI_TIER_COLORS, STABILITY_TIER_COLORS, hexWithAlpha } from "./colors";
import { stability as stabilityData } from "@/data";

const NODE_ID: Record<string, string> = {
  "United States": "US",
  China: "China",
  "European Economic Area": "EEA",
  India: "India",
  "Russo-Kazakh": "RussoKazakh",
  Japan: "Japan",
  "South Korea": "SouthKorea",
  Brazil: "Brazil",
  Canada: "Canada",
  Iran: "Iran",
  Mexico: "Mexico",
  Indonesia: "Indonesia",
  Singapore: "Singapore",
  "United Kingdom": "UK",
  Thailand: "Thailand",
  Pakistan: "Pakistan",
  Philippines: "Philippines",
  "MENA ex-Iran": "MENA",
  Other: "Other",
};

export function getNodeId(name: string): string {
  return NODE_ID[name] ?? name.replace(/\s+/g, "");
}

export function getNodeLabel(name: string): string {
  if (name === "European Economic Area") return "EEA";
  if (name === "Russo-Kazakh") return "Russo-Kazakh";
  if (name === "MENA ex-Iran") return "MENA";
  return name;
}

export type ColorMode = "alignment" | "hhi" | "scenario" | "stability";

interface BuildGraphOpts {
  tradeMatrix: TradeMatrix;
  alignments: AlignmentEntry[];
  riskMetrics: RiskMetrics;
  consumers: Consumer[];
  producers: Producer[];
  colorMode: ColorMode;
  activeScenario: string | null;
  disruptedEdges: Set<string>;
  flowThreshold: number;
  alignmentFilter: Set<AlignmentCategory> | null;
}

function getAlignmentColor(
  entity: string,
  alignments: AlignmentEntry[],
): string {
  const entry = alignments.find((a) => a.entity === entity);
  if (!entry) return "#6b7280";
  return ALIGNMENT_COLORS[entry.alignment] ?? "#6b7280";
}

function getNodeColor(
  entity: string,
  opts: BuildGraphOpts,
): string {
  switch (opts.colorMode) {
    case "alignment":
      return getAlignmentColor(entity, opts.alignments);
    case "hhi": {
      const metrics = opts.riskMetrics.per_consumer[entity];
      if (!metrics) return "#6b7280";
      return HHI_TIER_COLORS[metrics.hhi.tier] ?? "#6b7280";
    }
    case "scenario": {
      if (!opts.activeScenario) return getAlignmentColor(entity, opts.alignments);
      const metrics = opts.riskMetrics.per_consumer[entity];
      if (!metrics) return "#6b7280";
      const impact = metrics.scenario_impacts[opts.activeScenario];
      if (!impact || impact.disrupted_supply_pct === 0) return "#22c55e";
      if (impact.disrupted_supply_pct < 20) return "#eab308";
      if (impact.disrupted_supply_pct < 50) return "#f97316";
      return "#ef4444";
    }
    case "stability": {
      const stab = stabilityData.find((s) => s.country === entity);
      if (!stab) return "#6b7280";
      return STABILITY_TIER_COLORS[stab.stability_tier] ?? "#6b7280";
    }
    default:
      return "#6b7280";
  }
}

export function buildGraphData(opts: BuildGraphOpts): {
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const alignmentMap = new Map(opts.alignments.map((a) => [a.entity, a]));
  const consumerSet = new Set(opts.consumers.map((c) => c.country));
  const producerMap = new Map(opts.producers.map((p) => [p.country, p]));

  const filteredEntities = new Set<string>();
  if (opts.alignmentFilter) {
    for (const a of opts.alignments) {
      if (opts.alignmentFilter.has(a.alignment)) {
        filteredEntities.add(a.entity);
      }
    }
  }

  const nodes: GraphNode[] = [];
  const nodeIds = new Set<string>();

  for (const c of opts.consumers) {
    if (opts.alignmentFilter && !filteredEntities.has(c.country)) continue;
    const id = getNodeId(c.country);
    if (nodeIds.has(id)) continue;
    nodeIds.add(id);
    nodes.push({
      id,
      label: getNodeLabel(c.country),
      fill: getNodeColor(c.country, opts),
      size: Math.sqrt(c.consumption_mbd) * 3,
      data: { entity: c.country, type: "consumer" },
    });
  }

  // Producer-only nodes (not already added as consumers)
  for (const p of opts.producers) {
    if (consumerSet.has(p.country)) continue;
    if (opts.alignmentFilter && !filteredEntities.has(p.country)) continue;
    const id = getNodeId(p.country);
    if (nodeIds.has(id)) continue;
    nodeIds.add(id);
    nodes.push({
      id,
      label: getNodeLabel(p.country),
      fill: getNodeColor(p.country, opts),
      size: Math.sqrt(p.oilProduction) * 3,
      data: { entity: p.country, type: "producer" },
    });
  }

  const edges: GraphEdge[] = [];
  for (const row of opts.tradeMatrix.matrix) {
    if (opts.alignmentFilter && !filteredEntities.has(row.consumer)) continue;
    const consumerId = getNodeId(row.consumer);

    for (const [producer, pct] of Object.entries(row.supply_pct)) {
      if (pct < opts.flowThreshold || producer === row.consumer) continue;
      if (opts.alignmentFilter && !filteredEntities.has(producer)) continue;

      const producerId = getNodeId(producer);
      if (!nodeIds.has(producerId)) {
        const prod = producerMap.get(producer);
        if (!prod) continue;
        nodeIds.add(producerId);
        nodes.push({
          id: producerId,
          label: getNodeLabel(producer),
          fill: getNodeColor(producer, opts),
          size: Math.sqrt(prod.oilProduction) * 3,
          data: { entity: producer, type: "producer" },
        });
      }

      const edgeKey = `${producer}->${row.consumer}`;
      const isDisrupted = opts.disruptedEdges.has(edgeKey);
      const producerAlignment = alignmentMap.get(producer);
      const baseColor = producerAlignment
        ? ALIGNMENT_COLORS[producerAlignment.alignment]
        : "#6b7280";

      edges.push({
        id: `${producerId}-${consumerId}-${pct}`,
        source: producerId,
        target: consumerId,
        size: Math.sqrt(pct) * 0.3,
        label: `${pct.toFixed(1)}%`,
        fill: isDisrupted ? "#ef4444" : hexWithAlpha(baseColor, 0.6),
        data: { pct, producer, consumer: row.consumer, disrupted: isDisrupted },
      });
    }
  }

  return { nodes, edges };
}
