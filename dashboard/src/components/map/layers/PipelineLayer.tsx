import { Polyline, Popup } from "react-leaflet";
import { fmtNumber } from "@/lib/format";
import { geoCoordinates } from "@/data";
import type { LatLngExpression } from "leaflet";

const STATUS_STYLES: Record<
  string,
  { color: string; opacity: number }
> = {
  active: { color: "#f97316", opacity: 0.8 },
  reduced: { color: "#eab308", opacity: 0.7 },
  "shut-in": { color: "#6b7280", opacity: 0.5 },
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  reduced: "Reduced",
  "shut-in": "Shut-in",
};

export function PipelineLayer() {
  return (
    <>
      {Object.entries(geoCoordinates.pipelines).map(([name, pipeline]) => {
        const positions: LatLngExpression[] = pipeline.waypoints.map(
          ([lat, lng]) => [lat, lng] as LatLngExpression,
        );
        const status = pipeline.status ?? "active";
        const style = STATUS_STYLES[status] ?? STATUS_STYLES.active;

        return (
          <Polyline
            key={name}
            positions={positions}
            pathOptions={{
              color: style.color,
              weight: 3,
              dashArray: "8, 6",
              opacity: style.opacity,
            }}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1 text-xs">
                <p className="text-sm font-bold">{name}</p>
                {pipeline.countries && pipeline.countries.length > 0 && (
                  <p className="text-muted-foreground">
                    {pipeline.countries.join(" \u2192 ")}
                  </p>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Capacity</span>
                  <span className="font-medium">
                    {fmtNumber(pipeline.capacity_mbd)} mbd
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Operator</span>
                  <span className="font-medium">{pipeline.operator}</span>
                </div>
                {status !== "active" && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <span className="font-medium">
                      {STATUS_LABELS[status] ?? status}
                    </span>
                  </div>
                )}
              </div>
            </Popup>
          </Polyline>
        );
      })}
    </>
  );
}
