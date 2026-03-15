import { useState, useMemo } from "react";
import { MapContainer } from "react-leaflet";
import { ThemeAwareTileLayer } from "@/components/map/ThemeAwareTileLayer";
import { ChoroplethLayer } from "@/components/map/layers/ChoroplethLayer";
import { ChokepointLayer } from "@/components/map/layers/ChokepointLayer";
import { PipelineLayer } from "@/components/map/layers/PipelineLayer";
import { TradeRouteLayer } from "@/components/map/layers/TradeRouteLayer";
import { ReserveBubbleLayer } from "@/components/map/layers/ReserveBubbleLayer";
import { GDELTGeoLayer } from "@/components/map/layers/GDELTGeoLayer";
import { ScenarioOverlayLayer } from "@/components/map/layers/ScenarioOverlayLayer";
import { MapControlPanel } from "@/components/map/MapControlPanel";
import { MapLegend } from "@/components/map/MapLegend";
import { ScenarioKpiBar } from "@/components/map/ScenarioKpiBar";
import { EntityPopup } from "@/components/map/EntityPopup";
import { useMapConfig } from "@/hooks/useMapConfig";
import { getDisruptedEdges } from "@/lib/scenario-engine";
import { scenarios, chokepoints, tradeMatrix } from "@/data";
import "leaflet/dist/leaflet.css";

export default function MapView() {
  const { config, set, toggleLayer, reset } = useMapConfig();
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);

  const disruptedEdges = useMemo(() => {
    if (!config.activeScenario) return new Set<string>();
    return getDisruptedEdges(
      config.activeScenario,
      scenarios,
      chokepoints.routes,
      tradeMatrix,
    );
  }, [config.activeScenario]);

  return (
    <div className="relative flex h-[calc(100vh-7rem)] gap-0 -m-4 lg:-m-6">
      <MapContainer
        center={[25, 45]}
        zoom={3}
        className="h-full w-full"
        zoomControl={true}
      >
        <ThemeAwareTileLayer />

        {config.visibleLayers.has("choropleth") && (
          <ChoroplethLayer
            mode={config.choroplethMode}
            onEntityClick={setSelectedEntity}
          />
        )}

        {config.visibleLayers.has("tradeRoutes") && (
          <TradeRouteLayer
            filterProducer={config.routeFilterProducer}
            filterConsumer={config.routeFilterConsumer}
            disruptedEdges={config.activeScenario ? disruptedEdges : undefined}
          />
        )}

        {config.visibleLayers.has("chokepoints") && <ChokepointLayer />}
        {config.visibleLayers.has("pipelines") && <PipelineLayer />}
        {config.visibleLayers.has("reserves") && <ReserveBubbleLayer />}

        {config.visibleLayers.has("gdeltGeo") && (
          <GDELTGeoLayer queryFilter={config.gdeltQueryFilter} />
        )}

        {config.activeScenario && config.visibleLayers.has("scenarioOverlay") && (
          <ScenarioOverlayLayer
            scenarioId={config.activeScenario}
            disruptedEdges={disruptedEdges}
          />
        )}

        {selectedEntity && (
          <EntityPopup
            entity={selectedEntity}
            onClose={() => setSelectedEntity(null)}
          />
        )}
      </MapContainer>

      <MapControlPanel
        config={config}
        set={set}
        toggleLayer={toggleLayer}
        reset={reset}
      />

      <MapLegend mode={config.choroplethMode} />

      {config.activeScenario && (
        <ScenarioKpiBar
          scenarioId={config.activeScenario}
          onClose={() => set("activeScenario", null)}
        />
      )}
    </div>
  );
}
