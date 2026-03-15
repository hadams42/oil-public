import { CircleMarker, Popup } from "react-leaflet";
import { Badge } from "@/components/ui/badge";
import { fmtNumber } from "@/lib/format";
import { reserves, geoCoordinates } from "@/data";

function reserveColor(days: number): string {
  if (days < 30) return "#ef4444";
  if (days < 60) return "#eab308";
  return "#22c55e";
}

export function ReserveBubbleLayer() {
  return (
    <>
      {reserves.map((r) => {
        const geo = geoCoordinates.entities[r.country];
        if (!geo) return null;

        const days = r.days_of_total_consumption_cover;
        const radius = Math.min(30, Math.max(5, days / 5));
        const color = reserveColor(days);

        return (
          <CircleMarker
            key={r.country}
            center={[geo.lat, geo.lng]}
            radius={radius}
            pathOptions={{
              fillColor: color,
              fillOpacity: 0.5,
              color,
              weight: 1.5,
              opacity: 0.8,
            }}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{r.country}</p>
                  {r.iea_member && (
                    <Badge variant="outline" className="text-[9px] px-1 py-0">
                      IEA
                    </Badge>
                  )}
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SPR</span>
                  <span className="font-medium">
                    {fmtNumber(r.spr_million_barrels, 0)} mb
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Commercial</span>
                  <span className="font-medium">
                    {fmtNumber(r.commercial_stocks_million_barrels, 0)} mb
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-medium">
                    {fmtNumber(r.total_stocks_million_barrels, 0)} mb
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Days Cover</span>
                  <span className="font-medium" style={{ color }}>
                    {days}d
                  </span>
                </div>
                {r.days_of_net_import_cover !== null && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Net Import Cover
                    </span>
                    <span className="font-medium">
                      {r.days_of_net_import_cover}d
                    </span>
                  </div>
                )}
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </>
  );
}
