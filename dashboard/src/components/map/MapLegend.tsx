import { Card, CardContent } from "@/components/ui/card";
import { HHI_TIER_COLORS } from "@/lib/colors";
import type { ChoroplethMode } from "@/types";

const HHI_ENTRIES = Object.entries(HHI_TIER_COLORS) as [string, string][];

interface Props {
  mode: ChoroplethMode;
}

export function MapLegend({ mode }: Props) {
  return (
    <Card className="absolute bottom-8 left-4 z-[1000] max-w-[calc(100vw-2rem)] bg-card/90 backdrop-blur-sm">
      <CardContent className="space-y-2 p-3">
        {mode === "risk" && (
          <>
            <p className="text-[10px] font-medium text-muted-foreground">
              HHI Concentration Risk
            </p>
            <div className="space-y-0.5">
              {HHI_ENTRIES.map(([tier, color]) => (
                <div key={tier} className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-[9px] text-muted-foreground">
                    {tier}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {mode === "production" && (
          <>
            <p className="text-[10px] font-medium text-muted-foreground">
              Oil Production
            </p>
            <div className="flex items-center gap-1">
              <div
                className="h-2.5 w-24 rounded-sm"
                style={{
                  background:
                    "linear-gradient(to right, rgba(59,130,246,0.15), rgba(59,130,246,0.9))",
                }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-muted-foreground">
              <span>Low</span>
              <span>High mbd</span>
            </div>
          </>
        )}

        {mode === "consumption" && (
          <>
            <p className="text-[10px] font-medium text-muted-foreground">
              Oil Consumption
            </p>
            <div className="flex items-center gap-1">
              <div
                className="h-2.5 w-24 rounded-sm"
                style={{
                  background:
                    "linear-gradient(to right, rgba(139,92,246,0.15), rgba(139,92,246,0.9))",
                }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-muted-foreground">
              <span>Low</span>
              <span>High mbd</span>
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded bg-blue-500" />
            <span className="text-[9px] text-muted-foreground">
              Tanker route
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 rounded border-t-2 border-dashed border-orange-500" />
            <span className="text-[9px] text-muted-foreground">Pipeline</span>
          </div>
          <div className="flex items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0">
              <circle cx="6" cy="6" r="5" fill="#ef4444" fillOpacity={0.8} stroke="#fff" strokeWidth="1.5" />
            </svg>
            <span className="text-[9px] text-muted-foreground">
              Chokepoint
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 12 12" className="shrink-0">
              <circle cx="6" cy="6" r="5" fill="#22c55e" fillOpacity={0.5} stroke="#22c55e" strokeWidth="1" />
            </svg>
            <span className="text-[9px] text-muted-foreground">
              Reserve
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
