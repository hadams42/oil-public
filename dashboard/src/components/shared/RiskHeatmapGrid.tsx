import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { riskMetrics } from "@/data";
import { EntityLink } from "./EntityLink";

const EXCLUDED = new Set(["MENA ex-Iran", "Other"]);

function blendedScore(entity: string): number {
  const m = riskMetrics.per_consumer[entity];
  if (!m) return 0;
  const hhiNorm = Math.min(m.hhi.value / 10000, 1) * 100;
  const alignNorm = m.alignment_risk.composite_score;
  return Math.round(hhiNorm * 0.6 + alignNorm * 0.4);
}

function scoreColor(score: number): string {
  if (score < 25) return "oklch(0.65 0.18 145)";
  if (score < 50) return "oklch(0.75 0.15 85)";
  if (score < 75) return "oklch(0.70 0.18 55)";
  return "oklch(0.60 0.22 27)";
}

export function RiskHeatmapGrid() {
  const entries = Object.keys(riskMetrics.per_consumer)
    .filter((c) => !EXCLUDED.has(c))
    .map((c) => ({ entity: c, score: blendedScore(c) }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {entries.map(({ entity, score }) => {
        const m = riskMetrics.per_consumer[entity];
        const hhiVal = m ? m.hhi.value : 0;
        const alignVal = m ? m.alignment_risk.composite_score : 0;

        return (
          <Tooltip key={entity}>
            <TooltipTrigger asChild>
              <EntityLink entity={entity} className="no-underline">
                <div
                  className="rounded-md px-3 py-2 text-white transition-transform hover:scale-[1.02]"
                  style={{ backgroundColor: scoreColor(score) }}
                >
                  <p className="text-xs font-medium leading-tight">{entity}</p>
                  <p className="text-lg font-bold">{score}</p>
                </div>
              </EntityLink>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
              Blended risk {score}/100 — HHI {hhiVal.toLocaleString()} (60%) + Alignment {alignVal.toFixed(0)} (40%)
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
