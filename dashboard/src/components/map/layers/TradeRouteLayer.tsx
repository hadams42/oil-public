import { useMemo, useState } from "react";
import { Polyline, Popup, useMap, useMapEvents } from "react-leaflet";
import { fmtPct } from "@/lib/format";
import { chokepoints, shippingRoutes } from "@/data";
import type { LatLngExpression } from "leaflet";

function splitAtAntimeridian(
  waypoints: [number, number][],
): LatLngExpression[][] {
  const segments: LatLngExpression[][] = [];
  let current: LatLngExpression[] = [];

  for (let i = 0; i < waypoints.length; i++) {
    const [lat, lng] = waypoints[i];

    if (i > 0) {
      const prevLng = waypoints[i - 1][1];
      if (Math.abs(lng - prevLng) > 180) {
        const prevLat = waypoints[i - 1][0];
        const dLng =
          lng > prevLng ? lng - 360 - prevLng : lng + 360 - prevLng;
        const t = (-180 - prevLng) / dLng;
        if (prevLng < 0) {
          const crossLat = prevLat + t * (lat - prevLat);
          current.push([crossLat, -180] as LatLngExpression);
          segments.push(current);
          current = [[crossLat, 180] as LatLngExpression];
        } else {
          const tPos = (180 - prevLng) / (lng + 360 - prevLng);
          const crossLat = prevLat + tPos * (lat - prevLat);
          current.push([crossLat, 180] as LatLngExpression);
          segments.push(current);
          current = [[crossLat, -180] as LatLngExpression];
        }
      }
    }

    current.push([lat, lng] as LatLngExpression);
  }

  if (current.length > 0) segments.push(current);
  return segments;
}

interface Props {
  filterProducer: string | null;
  filterConsumer: string | null;
  disruptedEdges?: Set<string>;
}

export function TradeRouteLayer({
  filterProducer,
  filterConsumer,
  disruptedEdges,
}: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const zoomFactor = Math.min(1, Math.max(0.15, (zoom - 2) / 6));

  const routeData = useMemo(() => {
    const routeMap = new Map(
      chokepoints.routes.map((r) => [`${r.producer}->${r.consumer}`, r]),
    );

    return shippingRoutes.routes
      .map((sr) => {
        const key = `${sr.producer}->${sr.consumer}`;
        const meta = routeMap.get(key);
        return { ...sr, key, meta };
      })
      .filter(({ meta }) => !!meta)
      .filter(({ meta }) => {
        if (filterProducer && meta!.producer !== filterProducer) return false;
        if (filterConsumer && meta!.consumer !== filterConsumer) return false;
        return true;
      });
  }, [filterProducer, filterConsumer]);

  return (
    <>
      {routeData.map(({ key, waypoints, meta }) => {
        if (!meta) return null;

        const segments = splitAtAntimeridian(waypoints);

        const isDisrupted = disruptedEdges?.has(key);
        const isPipeline =
          meta.transport_mode === "pipeline" ||
          meta.transport_mode === "mixed";
        const baseWeight = Math.min(8, Math.max(1, meta.supply_pct / 8));
        const weight = Math.max(1, baseWeight * zoomFactor);

        const color = isDisrupted
          ? "#ef4444"
          : isPipeline
            ? "#f97316"
            : "#3b82f6";

        const opacity =
          disruptedEdges && disruptedEdges.size > 0 && !isDisrupted
            ? 0.15
            : 0.6;

        const pathOptions = {
          color,
          weight: isDisrupted ? weight + 2 * zoomFactor : weight,
          opacity,
          dashArray: isPipeline ? "8, 6" : undefined,
        };

        const popup = (
          <Popup>
            <div className="min-w-[180px] space-y-1 text-xs">
              <p className="text-sm font-bold">
                {meta.producer} &rarr; {meta.consumer}
              </p>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Supply Share</span>
                <span className="font-medium">{fmtPct(meta.supply_pct)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mode</span>
                <span className="font-medium capitalize">
                  {meta.transport_mode}
                </span>
              </div>
              {meta.primary_route_chokepoints.length > 0 && (
                <div>
                  <span className="text-muted-foreground">
                    Chokepoints:{" "}
                  </span>
                  <span>
                    {meta.primary_route_chokepoints.join(", ")}
                  </span>
                </div>
              )}
            </div>
          </Popup>
        );

        return segments.map((positions, i) => (
          <Polyline
            key={`${key}__seg${i}`}
            positions={positions}
            pathOptions={pathOptions}
          >
            {i === 0 && popup}
          </Polyline>
        ));
      })}
    </>
  );
}
