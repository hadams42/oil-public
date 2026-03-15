import { useState, useCallback } from "react";
import type { ChoroplethMode, MapLayerId } from "@/types";

export interface MapConfig {
  choroplethMode: ChoroplethMode;
  activeScenario: string | null;
  visibleLayers: Set<MapLayerId>;
  routeFilterProducer: string | null;
  routeFilterConsumer: string | null;
  gdeltQueryFilter: string | null;
}

const DEFAULT_LAYERS: MapLayerId[] = [
  "choropleth",
  "tradeRoutes",
  "chokepoints",
  "pipelines",
  "reserves",
  "scenarioOverlay",
];

const DEFAULTS: MapConfig = {
  choroplethMode: "alignment",
  activeScenario: null,
  visibleLayers: new Set(DEFAULT_LAYERS),
  routeFilterProducer: null,
  routeFilterConsumer: null,
  gdeltQueryFilter: null,
};

export function useMapConfig() {
  const [config, setConfig] = useState<MapConfig>({ ...DEFAULTS, visibleLayers: new Set(DEFAULT_LAYERS) });

  const set = useCallback(<K extends keyof MapConfig>(key: K, val: MapConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: val }));
  }, []);

  const toggleLayer = useCallback((layerId: MapLayerId) => {
    setConfig((prev) => {
      const next = new Set(prev.visibleLayers);
      if (next.has(layerId)) next.delete(layerId);
      else next.add(layerId);
      return { ...prev, visibleLayers: next };
    });
  }, []);

  const reset = useCallback(() => {
    setConfig({ ...DEFAULTS, visibleLayers: new Set(DEFAULT_LAYERS) });
  }, []);

  return { config, set, toggleLayer, reset };
}
