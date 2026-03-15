import type { Scenario, ChokepointRoute, TradeMatrix } from "@/types";

/**
 * Returns the set of edge IDs ("producer->consumer") disrupted by a scenario.
 * For chokepoint scenarios: any route whose primary chokepoints overlap the affected list.
 * For producer scenarios: all edges originating from affected producers.
 */
export function getDisruptedEdges(
  scenarioId: string,
  scenarios: Scenario[],
  routes: ChokepointRoute[],
  tradeMatrix: TradeMatrix,
): Set<string> {
  const scenario = scenarios.find((s) => s.id === scenarioId);
  if (!scenario) return new Set();

  const disrupted = new Set<string>();

  if (scenario.trigger_type === "chokepoint") {
    const affected = new Set(scenario.affected_chokepoints);
    for (const route of routes) {
      const hits = route.primary_route_chokepoints.some((cp) =>
        affected.has(cp),
      );
      if (hits) {
        disrupted.add(`${route.producer}->${route.consumer}`);
      }
    }
  } else {
    const affectedProducers = new Set(scenario.affected_producers);
    for (const row of tradeMatrix.matrix) {
      for (const producer of Object.keys(row.supply_pct)) {
        if (affectedProducers.has(producer) && row.supply_pct[producer] >= 2) {
          disrupted.add(`${producer}->${row.consumer}`);
        }
      }
    }
  }

  return disrupted;
}
