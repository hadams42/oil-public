import { useState, useMemo } from "react";
import { Anchor, Factory } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScenarioImpactBar } from "@/components/charts/ScenarioImpactBar";
import { ReserveAdequacyBar } from "@/components/charts/ReserveAdequacyBar";
import { TradeNetwork } from "@/components/network/TradeNetwork";
import { KpiCard } from "@/components/shared/KpiCard";
import { InfoTip } from "@/components/shared/InfoTip";
import {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
} from "@/components/ui/hover-card";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { buildGraphData } from "@/lib/graph";
import { getDisruptedEdges } from "@/lib/scenario-engine";
import { SIGNAL_LEVEL_COLORS } from "@/lib/colors";
import { LikelihoodBadge } from "@/components/shared/LikelihoodBadge";
import { fmtNumber, fmtPct } from "@/lib/format";
import { signalLabel } from "@/lib/signals";
import {
  scenarios,
  scenarioMeta,
  riskMetrics,
  tradeMatrix,
  alignments,
  consumers,
  producers,
  chokepoints,
  signals,
} from "@/data";
import type { ScenarioSignal } from "@/types";
import { Zap, Clock, DollarSign, Radio } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ScenarioSimulator() {
  const [selectedId, setSelectedId] = useState<string>(scenarios[0]?.id ?? "");
  const [compareId, setCompareId] = useState<string>("");

  const selected = scenarios.find((s) => s.id === selectedId);
  const summary = selectedId ? riskMetrics.per_scenario[selectedId] : null;

  const disruptedEdges = useMemo(() => {
    if (!selectedId) return new Set<string>();
    return getDisruptedEdges(selectedId, scenarios, chokepoints.routes, tradeMatrix);
  }, [selectedId]);

  const miniGraph = useMemo(
    () =>
      buildGraphData({
        tradeMatrix,
        alignments,
        riskMetrics,
        consumers,
        producers,
        colorMode: "scenario",
        activeScenario: selectedId || null,
        disruptedEdges,
        flowThreshold: 2,
        alignmentFilter: null,
      }),
    [selectedId, disruptedEdges],
  );

  const signalMap = useMemo(() => {
    const map = new Map<string, ScenarioSignal>();
    for (const s of signals.signals) map.set(s.scenarioId, s);
    return map;
  }, []);

  return (
    <div className="space-y-6">
      {/* Scenario cards */}
      <div className="flex flex-wrap gap-2">
        {scenarios.map((s) => (
          <HoverCard key={s.id}>
            <HoverCardTrigger asChild>
              <Card
                className={cn(
                  "w-[calc(50%-4px)] sm:w-[calc(33.33%-5.33px)] lg:w-[calc(25%-6px)] cursor-pointer transition-all",
                  s.id === selectedId && "ring-2 ring-primary",
                )}
                onClick={() => setSelectedId(s.id)}
              >
                <CardContent className="p-2 space-y-0.5">
                  <div className="flex items-center gap-2">
                    {s.trigger_type === "chokepoint" ? (
                      <Anchor className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : (
                      <Factory className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                    <span className="text-sm font-medium leading-tight">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <LikelihoodBadge
                      tier={s.likelihood_tier}
                      rationale={s.likelihood_rationale}
                      updatedAt={s.likelihood_updated_at}
                    />
                    {(() => {
                      const sig = signalMap.get(s.id);
                      if (!sig || sig.signalLevel === "baseline") return null;
                      return (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              className={cn(
                                "inline-block h-2 w-2 rounded-full",
                                sig.signalLevel === "critical" && "animate-pulse",
                              )}
                              style={{ backgroundColor: SIGNAL_LEVEL_COLORS[sig.signalLevel] }}
                            />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-xs">
                            GDELT signal: {signalLabel(sig.signalLevel)} ({sig.volumeAnomaly.toFixed(1)}x baseline)
                          </TooltipContent>
                        </Tooltip>
                      );
                    })()}
                    <span className="text-xs text-muted-foreground">
                      +{s.price_impact_pct}% price
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.duration_months}mo</p>
                </CardContent>
              </Card>
            </HoverCardTrigger>
            <HoverCardContent side="bottom" className="text-xs leading-relaxed">
              {/* Header */}
              <div className="px-3 pt-3 pb-2 space-y-1">
                <div className="flex items-center gap-2">
                  {s.trigger_type === "chokepoint" ? (
                    <Anchor className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <Factory className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span className="font-semibold text-sm">{s.name}</span>
                </div>
                <p className="text-muted-foreground">{s.description}</p>
              </div>

              {/* Assumptions */}
              <div className="border-t border-border/40 px-3 py-2 space-y-1.5">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Assumptions
                </p>
                <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                  <span className="text-muted-foreground">Type</span>
                  <span>{s.trigger_type === "chokepoint" ? "Chokepoint disruption" : "Producer disruption"}</span>
                  <span className="text-muted-foreground">Affects</span>
                  <span>{(s.affected_chokepoints.length ? s.affected_chokepoints : s.affected_producers).join(", ")}</span>
                  <span className="text-muted-foreground">Reduction</span>
                  <span>{s.supply_reduction_pct}%</span>
                  <span className="text-muted-foreground">Duration</span>
                  <span>{s.duration_months}mo</span>
                  <span className="text-muted-foreground">Price Impact</span>
                  <span>+{s.price_impact_pct}%</span>
                  <span className="text-muted-foreground">Likelihood</span>
                  <span>
                    <LikelihoodBadge
                      tier={s.likelihood_tier}
                      rationale={s.likelihood_rationale}
                      updatedAt={s.likelihood_updated_at}
                    />
                  </span>
                </div>
              </div>

              {/* Precedent */}
              <div className="border-t border-border/40 px-3 py-2 space-y-1">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Precedent
                </p>
                <p className="italic text-muted-foreground">{s.historical_precedent}</p>
              </div>

              {/* Footer */}
              <div className="border-t border-border/40 px-3 py-1.5 text-[10px] text-muted-foreground flex items-center gap-1.5">
                <span>{scenarioMeta.year} baseline</span>
                <span>·</span>
                <span>Sources: {scenarioMeta.sources.join(", ")}</span>
              </div>
            </HoverCardContent>
          </HoverCard>
        ))}
      </div>

      {/* KPIs */}
      {selected && summary && (
        <div className="flex flex-wrap gap-3">
          <KpiCard
            title={<InfoTip term="supplyAtRisk">Supply at Risk</InfoTip>}
            value={`${fmtNumber(summary.global_supply_at_risk_mbd)} mbd`}
            icon={Zap}
            color="#ef4444"
          />
          <KpiCard
            title={<InfoTip term="priceImpact">Price Impact</InfoTip>}
            value={fmtPct(summary.price_impact_pct, 0)}
            icon={DollarSign}
            color="#f97316"
          />
          <KpiCard
            title="Duration"
            value={`${summary.duration_months}mo`}
            icon={Clock}
            color="#3b82f6"
          />
        </div>
      )}

      {(() => {
        const sig = selected ? signalMap.get(selected.id) : null;
        if (!sig) return null;
        return (
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4" style={{ color: SIGNAL_LEVEL_COLORS[sig.signalLevel] }} />
                  <span className="text-sm font-semibold">
                    GDELT Signal: {signalLabel(sig.signalLevel)}
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-current"
                    style={{ color: SIGNAL_LEVEL_COLORS[sig.signalLevel] }}
                  >
                    {sig.volumeAnomaly.toFixed(1)}x volume
                  </Badge>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  Updated {new Date(sig.fetchedAt).toLocaleDateString()}
                </span>
              </div>
              {sig.topHeadlines.length > 0 && (
                <ul className="space-y-1">
                  {sig.topHeadlines.map((h, i) => (
                    <li key={i} className="text-xs">
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {h.title}
                      </a>
                      <span className="text-muted-foreground ml-1">({h.domain})</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[10px] text-muted-foreground">
                {sig.articleCountRecent} articles in last 3 days vs {sig.articleCount14d} in 14-day window.
                Source: GDELT DOC 2.0
              </p>
            </CardContent>
          </Card>
        );
      })()}

      <Tabs defaultValue="single">
        <TabsList>
          <TabsTrigger value="single">Single Scenario</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="space-y-6">
          {selectedId && (
            <div className="grid gap-6 lg:grid-cols-2">
              <section>
                <h3 className="mb-2 text-sm font-semibold">
                  <InfoTip term="supplyAtRisk">Consumer Impact</InfoTip>
                </h3>
                <ScenarioImpactBar scenarioId={selectedId} />
              </section>
              <section>
                <h3 className="mb-2 text-sm font-semibold">
                  <InfoTip term="reserveAdequacy">Reserve Adequacy</InfoTip>
                </h3>
                <ReserveAdequacyBar scenarioId={selectedId} />
              </section>
            </div>
          )}
          <section>
            <h3 className="mb-2 text-sm font-semibold">Network View</h3>
            <TradeNetwork
              nodes={miniGraph.nodes}
              edges={miniGraph.edges}
              layoutType="forceDirected2d"
              compact
            />
          </section>
        </TabsContent>

        <TabsContent value="compare" className="space-y-4">
          <div className="flex gap-4">
            <Select value={selectedId} onValueChange={setSelectedId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Scenario A" /></SelectTrigger>
              <SelectContent>
                {scenarios.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={compareId} onValueChange={setCompareId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Scenario B" /></SelectTrigger>
              <SelectContent>
                {scenarios.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <section>
              <h3 className="mb-2 text-sm font-semibold">
                {scenarios.find((s) => s.id === selectedId)?.name ?? "Scenario A"}
              </h3>
              {selectedId && <ScenarioImpactBar scenarioId={selectedId} />}
            </section>
            <section>
              <h3 className="mb-2 text-sm font-semibold">
                {scenarios.find((s) => s.id === compareId)?.name ?? "Scenario B"}
              </h3>
              {compareId && <ScenarioImpactBar scenarioId={compareId} />}
            </section>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
