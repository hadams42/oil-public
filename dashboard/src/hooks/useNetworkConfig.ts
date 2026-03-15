import { useState, useCallback, useMemo } from "react";
import type { LayoutTypes } from "reagraph";
import type { AlignmentCategory } from "@/types";
import type { ColorMode } from "@/lib/graph";

export interface NetworkConfig {
  dimension: "2d" | "3d";
  layoutBase: "forceDirected" | "radialOut" | "circular" | "treeTd";
  colorMode: ColorMode;
  activeScenario: string | null;
  flowThreshold: number;
  alignmentFilter: Set<AlignmentCategory> | null;
  showEdgeLabels: boolean;
}

const ALL_ALIGNMENTS: AlignmentCategory[] = [
  "Western Alliance",
  "Western-Leaning",
  "Non-Aligned",
  "Swing",
  "Chinese Sphere",
  "Russian Sphere",
  "Sanctioned",
];

const DEFAULTS: NetworkConfig = {
  dimension: "2d",
  layoutBase: "forceDirected",
  colorMode: "alignment",
  activeScenario: null,
  flowThreshold: 2,
  alignmentFilter: null,
  showEdgeLabels: false,
};

export function useNetworkConfig() {
  const [config, setConfig] = useState<NetworkConfig>(DEFAULTS);

  const layoutType: LayoutTypes = useMemo(
    () => `${config.layoutBase}${config.dimension === "3d" ? "3d" : "2d"}` as LayoutTypes,
    [config.layoutBase, config.dimension],
  );

  const set = useCallback(
    <K extends keyof NetworkConfig>(key: K, value: NetworkConfig[K]) =>
      setConfig((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const toggleAlignment = useCallback((cat: AlignmentCategory) => {
    setConfig((prev) => {
      const current = prev.alignmentFilter ?? new Set(ALL_ALIGNMENTS);
      const next = new Set(current);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return { ...prev, alignmentFilter: next.size === ALL_ALIGNMENTS.length ? null : next };
    });
  }, []);

  const reset = useCallback(() => setConfig(DEFAULTS), []);

  return { config, layoutType, set, toggleAlignment, reset };
}
