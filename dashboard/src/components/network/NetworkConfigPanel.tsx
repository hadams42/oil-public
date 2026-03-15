import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { RotateCcw, Tag } from "lucide-react";
import { InfoTip } from "@/components/shared/InfoTip";
import { ALIGNMENT_COLORS } from "@/lib/colors";
import { scenarios } from "@/data";
import type { AlignmentCategory } from "@/types";
import type { NetworkConfig } from "@/hooks/useNetworkConfig";
import type { ColorMode } from "@/lib/graph";

const ALL_ALIGNMENTS: AlignmentCategory[] = [
  "Western Alliance",
  "Western-Leaning",
  "Non-Aligned",
  "Swing",
  "Chinese Sphere",
  "Russian Sphere",
  "Sanctioned",
];

interface Props {
  config: NetworkConfig;
  set: <K extends keyof NetworkConfig>(key: K, val: NetworkConfig[K]) => void;
  toggleAlignment: (cat: AlignmentCategory) => void;
  reset: () => void;
}

export function NetworkConfigPanel({ config, set, toggleAlignment, reset, className }: Props & { className?: string }) {
  return (
    <div className={className ?? "flex w-64 shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-card p-4"}>
      <h3 className="text-sm font-semibold">Controls</h3>

      {/* Dimension */}
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">Dimension</legend>
        <ToggleGroup
          type="single"
          value={config.dimension}
          onValueChange={(v) => v && set("dimension", v as "2d" | "3d")}
          className="w-full"
        >
          <ToggleGroupItem value="2d" className="flex-1 text-xs">2D</ToggleGroupItem>
          <ToggleGroupItem value="3d" className="flex-1 text-xs">3D</ToggleGroupItem>
        </ToggleGroup>
      </fieldset>

      {/* Layout */}
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">Layout</legend>
        <Select
          value={config.layoutBase}
          onValueChange={(v) => set("layoutBase", v as NetworkConfig["layoutBase"])}
        >
          <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="forceDirected">Force Directed</SelectItem>
            <SelectItem value="radialOut">Radial</SelectItem>
            <SelectItem value="circular">Circular</SelectItem>
            <SelectItem value="treeTd">Tree</SelectItem>
          </SelectContent>
        </Select>
      </fieldset>

      {/* Color mode */}
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">
          <InfoTip term="colorMode" side="left">Color Mode</InfoTip>
        </legend>
        <Select
          value={config.colorMode}
          onValueChange={(v) => set("colorMode", v as ColorMode)}
        >
          <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="alignment">Alignment</SelectItem>
            <SelectItem value="hhi">HHI Tier</SelectItem>
            <SelectItem value="scenario">Scenario Impact</SelectItem>
            <SelectItem value="stability">Stability</SelectItem>
          </SelectContent>
        </Select>
      </fieldset>

      {/* Scenario overlay */}
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">
          <InfoTip term="scenarioOverlay" side="left">Scenario Overlay</InfoTip>
        </legend>
        <Select
          value={config.activeScenario ?? "none"}
          onValueChange={(v) => set("activeScenario", v === "none" ? null : v)}
        >
          <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            {scenarios.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </fieldset>

      {/* Flow threshold */}
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">
          <InfoTip term="flowThreshold" side="left">Flow Threshold</InfoTip>: {config.flowThreshold}%
        </legend>
        <Slider
          min={0}
          max={20}
          step={1}
          value={[config.flowThreshold]}
          onValueChange={([v]) => set("flowThreshold", v)}
        />
      </fieldset>

      {/* Alignment filter */}
      <fieldset>
        <legend className="mb-1 text-xs text-muted-foreground">
          <InfoTip term="alignmentFilter" side="left">Alignment Filter</InfoTip>
        </legend>
        <div className="flex flex-wrap gap-1">
          {ALL_ALIGNMENTS.map((cat) => {
            const active = !config.alignmentFilter || config.alignmentFilter.has(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleAlignment(cat)}
                className="flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[10px] transition-opacity"
                style={{
                  borderColor: ALIGNMENT_COLORS[cat],
                  opacity: active ? 1 : 0.3,
                }}
              >
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: ALIGNMENT_COLORS[cat] }}
                />
                {cat.replace(" Sphere", "").replace(" Alliance", "")}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Edge labels */}
      <Toggle
        pressed={config.showEdgeLabels}
        onPressedChange={(v) => set("showEdgeLabels", v)}
        className="w-full justify-start gap-2 text-xs"
      >
        <Tag className="h-3 w-3" />
        Edge Labels
      </Toggle>

      {/* Reset */}
      <Button variant="outline" size="sm" onClick={reset} className="mt-auto gap-2">
        <RotateCcw className="h-3 w-3" />
        Reset
      </Button>
    </div>
  );
}
