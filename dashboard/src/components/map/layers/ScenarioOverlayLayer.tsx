import { CircleMarker } from "react-leaflet";
import { geoCoordinates, scenarios, chokepoints } from "@/data";

interface Props {
  scenarioId: string;
  disruptedEdges: Set<string>;
}

export function ScenarioOverlayLayer({ scenarioId }: Props) {
  const scenario = scenarios.find((s) => s.id === scenarioId);
  if (!scenario) return null;

  const affectedChokepoints = scenario.affected_chokepoints;

  return (
    <>
      {affectedChokepoints.map((cpName) => {
        const coords = geoCoordinates.chokepoints[cpName];
        if (!coords) return null;

        const profile = chokepoints.profiles.find((p) => p.name === cpName);
        const baseRadius = profile
          ? Math.max(6, profile.throughput_mbd / 2)
          : 8;

        return (
          <CircleMarker
            key={`pulse-${cpName}`}
            center={[coords.lat, coords.lng]}
            radius={baseRadius + 8}
            pathOptions={{
              fillColor: "#ef4444",
              fillOpacity: 0.2,
              color: "#ef4444",
              weight: 2,
              opacity: 0.6,
              dashArray: "4, 4",
            }}
          />
        );
      })}
    </>
  );
}
