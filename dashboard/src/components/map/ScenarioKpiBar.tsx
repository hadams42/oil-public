import { X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fmtNumber, fmtPct } from "@/lib/format";
import { LikelihoodBadge } from "@/components/shared/LikelihoodBadge";
import { scenarios, riskMetrics } from "@/data";

interface Props {
  scenarioId: string;
  onClose: () => void;
}

export function ScenarioKpiBar({ scenarioId, onClose }: Props) {
  const scenario = scenarios.find((s) => s.id === scenarioId);
  const summary = riskMetrics.per_scenario[scenarioId];
  if (!scenario || !summary) return null;

  return (
    <Card className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] max-w-[calc(100vw-2rem)] bg-card/90 backdrop-blur-sm">
      <CardContent className="flex flex-wrap items-center gap-2 p-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold">{scenario.name}</span>
          <LikelihoodBadge
            tier={scenario.likelihood_tier}
            rationale={scenario.likelihood_rationale}
            updatedAt={scenario.likelihood_updated_at}
            size="xs"
          />
        </div>

        <div className="h-4 w-px bg-border" />

        <div className="flex gap-4 text-xs">
          <div>
            <span className="text-muted-foreground">At Risk </span>
            <span className="font-semibold">
              {fmtNumber(summary.global_supply_at_risk_mbd)} mbd
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Price </span>
            <span className="font-semibold">
              +{fmtPct(scenario.price_impact_pct, 0)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Duration </span>
            <span className="font-semibold">{scenario.duration_months}mo</span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 shrink-0"
          onClick={onClose}
        >
          <X className="h-3 w-3" />
        </Button>
      </CardContent>
    </Card>
  );
}
