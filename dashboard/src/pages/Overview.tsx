import { useMemo } from "react";
import { Link } from "react-router";
import { BarChart3, ShieldAlert, Fuel, Database, Zap, Radio } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/shared/KpiCard";
import { InfoTip } from "@/components/shared/InfoTip";
import { RiskHeatmapGrid } from "@/components/shared/RiskHeatmapGrid";
import { VulnerabilityCallout } from "@/components/shared/VulnerabilityCallout";
import { TradeNetwork } from "@/components/network/TradeNetwork";
import { buildGraphData } from "@/lib/graph";
import { fmtNumber } from "@/lib/format";
import { SIGNAL_LEVEL_COLORS } from "@/lib/colors";
import { signalLabel, isActiveSignal } from "@/lib/signals";
import {
  riskMetrics,
  scenarios,
  tradeMatrix,
  alignments,
  consumers,
  producers,
  signals,
} from "@/data";

export default function Overview() {
  const g = riskMetrics.global;
  const highLikelihood = scenarios.filter(
    (s) => s.likelihood_tier === "High" || s.likelihood_tier === "Active",
  ).length;
  const activeSignals = signals.signals.filter((s) => isActiveSignal(s.signalLevel));
  const criticalSignals = signals.signals.filter(
    (s) => s.signalLevel === "high" || s.signalLevel === "critical",
  );

  const { nodes, edges } = useMemo(
    () =>
      buildGraphData({
        tradeMatrix,
        alignments,
        riskMetrics,
        consumers,
        producers,
        colorMode: "alignment",
        activeScenario: null,
        disruptedEdges: new Set(),
        flowThreshold: 2,
        alignmentFilter: null,
      }),
    [],
  );

  return (
    <div className="space-y-6">
      {criticalSignals.length > 0 && (
        <Card className="border-orange-500/50 bg-orange-500/5">
          <CardContent className="flex items-start gap-3 p-3">
            <Radio className="h-4 w-4 mt-0.5 text-orange-500 shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                {criticalSignals.length} scenario{criticalSignals.length > 1 ? "s" : ""} with elevated GDELT activity
              </p>
              <div className="flex flex-wrap gap-2">
                {criticalSignals.map((sig) => {
                  const scenario = scenarios.find((sc) => sc.id === sig.scenarioId);
                  return (
                    <Link key={sig.scenarioId} to="/scenarios">
                      <Badge
                        variant="outline"
                        className="text-[10px] border-current cursor-pointer hover:bg-accent"
                        style={{ color: SIGNAL_LEVEL_COLORS[sig.signalLevel] }}
                      >
                        {scenario?.name ?? sig.scenarioId}: {signalLabel(sig.signalLevel)}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted-foreground">
                Based on GDELT news volume analysis. Updated {new Date(signals.metadata.fetchedAt).toLocaleDateString()}.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI row */}
      <div className="flex flex-wrap gap-3">
        <KpiCard
          title={<InfoTip term="hhi">Avg HHI</InfoTip>}
          value={fmtNumber(g.average_hhi, 0)}
          subtitle="Concentration index"
          icon={BarChart3}
          color="#f97316"
        />
        <KpiCard
          title={<InfoTip term="criticalConcentration">Critical Consumers</InfoTip>}
          value={`${g.consumers_in_critical_concentration.length} / ${Object.keys(riskMetrics.per_consumer).length}`}
          subtitle="HHI > 5000"
          icon={ShieldAlert}
          color="#ef4444"
        />
        <KpiCard
          title={<InfoTip term="spareCapacity">Spare Capacity</InfoTip>}
          value={`${fmtNumber(g.total_spare_capacity_mbd)} mbd`}
          icon={Fuel}
          color="#22c55e"
        />
        <KpiCard
          title={<InfoTip term="strategicReserves">Strategic Reserves</InfoTip>}
          value={`${fmtNumber(g.total_strategic_reserves_billion_barrels)}B bbl`}
          icon={Database}
          color="#3b82f6"
        />
        <KpiCard
          title={<InfoTip term="highLikelihood">High-Likelihood</InfoTip>}
          value={highLikelihood}
          subtitle="Scenarios"
          icon={Zap}
          color="#eab308"
        />
        <KpiCard
          title="Active Signals"
          value={activeSignals.length}
          subtitle="GDELT alerts"
          icon={Radio}
          color={activeSignals.length > 0 ? "#f97316" : "#6b7280"}
        />
      </div>

      {/* Heatmap */}
      <section>
        <h2 className="mb-3 text-sm font-semibold">
          <InfoTip term="blendedRiskScore">Consumer Risk Heatmap</InfoTip>
        </h2>
        <RiskHeatmapGrid />
      </section>

      {/* Mini network + vulnerabilities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Trade Network</h2>
            <Link to="/network">
              <Button variant="outline" size="sm">Explore Network</Button>
            </Link>
          </div>
          <TradeNetwork
            nodes={nodes}
            edges={edges}
            layoutType="forceDirected2d"
            compact
          />
        </section>
        <VulnerabilityCallout />
      </div>
    </div>
  );
}
