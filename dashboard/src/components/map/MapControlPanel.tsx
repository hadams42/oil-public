import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Route,
  Anchor,
  Minus,
  Database,
  Newspaper,
  Zap,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Map,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InfoTip } from "@/components/shared/InfoTip";
import { gdeltGeo, scenarios, signals } from "@/data";
import { SIGNAL_LEVEL_COLORS } from "@/lib/colors";
import type { ChoroplethMode, MapLayerId } from "@/types";
import type { MapConfig } from "@/hooks/useMapConfig";

const LAYER_ITEMS: { id: MapLayerId; label: string; icon: typeof Route }[] = [
  { id: "tradeRoutes", label: "Routes", icon: Route },
  { id: "chokepoints", label: "Chokepoints", icon: Anchor },
  { id: "pipelines", label: "Pipelines", icon: Minus },
  { id: "reserves", label: "Reserves", icon: Database },
  { id: "gdeltGeo", label: "GDELT News", icon: Newspaper },
  { id: "scenarioOverlay", label: "Scenario", icon: Zap },
];

interface Props {
  config: MapConfig;
  set: <K extends keyof MapConfig>(key: K, val: MapConfig[K]) => void;
  toggleLayer: (id: MapLayerId) => void;
  reset: () => void;
}

export function MapControlPanel({ config, set, toggleLayer, reset }: Props) {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );

  return (
    <Card className="absolute top-4 right-4 z-[1000] w-60 max-w-[calc(100vw-2rem)] bg-card/90 backdrop-blur-sm">
      <CardContent className="p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Map className="h-3.5 w-3.5 text-muted-foreground" />
            <h3 className="text-xs font-semibold">Controls</h3>
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-muted-foreground hover:text-foreground"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="space-y-3">
            <fieldset>
              <legend className="mb-1 text-[10px] text-muted-foreground">
                <InfoTip term="choroplethMode" side="left">
                  Choropleth
                </InfoTip>
              </legend>
              <Select
                value={config.choroplethMode}
                onValueChange={(v) =>
                  set("choroplethMode", v as ChoroplethMode)
                }
              >
                <SelectTrigger className="h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alignment">Alignment</SelectItem>
                  <SelectItem value="risk">Risk (HHI)</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                  <SelectItem value="consumption">Consumption</SelectItem>
                </SelectContent>
              </Select>
            </fieldset>

            <fieldset>
              <legend className="mb-1 text-[10px] text-muted-foreground">
                Layers
              </legend>
              <div className="flex flex-wrap gap-1">
                {LAYER_ITEMS.map(({ id, label, icon: Icon }) => (
                  <Toggle
                    key={id}
                    pressed={config.visibleLayers.has(id)}
                    onPressedChange={() => toggleLayer(id)}
                    className="h-6 gap-1 px-1.5 text-[10px]"
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                  </Toggle>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1 text-[10px] text-muted-foreground">
                <InfoTip term="scenarioOverlay" side="left">
                  Scenario
                </InfoTip>
              </legend>
              <Select
                value={config.activeScenario ?? "none"}
                onValueChange={(v) =>
                  set("activeScenario", v === "none" ? null : v)
                }
              >
                <SelectTrigger className="h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {scenarios.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </fieldset>

            {config.visibleLayers.has("gdeltGeo") && (
              <fieldset>
                <legend className="mb-1 text-[10px] text-muted-foreground">
                  GDELT News
                </legend>
                <Select
                  value={config.gdeltQueryFilter ?? "all"}
                  onValueChange={(v) =>
                    set("gdeltQueryFilter", v === "all" ? null : v)
                  }
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Queries</SelectItem>
                    {gdeltGeo.layers.map((l) => (
                      <SelectItem key={l.queryId} value={l.queryId}>
                        {l.queryLabel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {signals.signals.map((sig) => {
                    const scenario = scenarios.find(
                      (s) => s.id === sig.scenarioId,
                    );
                    return (
                      <Tooltip key={sig.scenarioId}>
                        <TooltipTrigger asChild>
                          <span
                            className="inline-block h-2 w-2 cursor-help rounded-full"
                            style={{
                              backgroundColor:
                                SIGNAL_LEVEL_COLORS[sig.signalLevel],
                            }}
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="text-[10px]">
                          {scenario?.name ?? sig.scenarioId}: {sig.signalLevel}
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
                <p className="mt-1 text-[9px] text-muted-foreground">
                  {gdeltGeo.layers.reduce((sum, l) => sum + l.pointCount, 0)}{" "}
                  locations ·{" "}
                  {new Date(gdeltGeo.metadata.fetchedAt).toLocaleDateString()}
                </p>
              </fieldset>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={reset}
              className="h-7 w-full gap-1.5 text-xs"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
