import { CircleMarker, Popup } from "react-leaflet";
import { fmtNumber, fmtPct } from "@/lib/format";
import { LikelihoodBadge } from "@/components/shared/LikelihoodBadge";
import { chokepoints, scenarios, geoCoordinates } from "@/data";

export function ChokepointLayer() {
  return (
    <>
      {chokepoints.profiles.map((cp) => {
        const coords = geoCoordinates.chokepoints[cp.name];
        if (!coords) return null;

        const radius = Math.max(6, cp.throughput_mbd / 2);
        const linked = scenarios.filter((s) =>
          s.affected_chokepoints.includes(cp.name),
        );

        return (
          <CircleMarker
            key={cp.name}
            center={[coords.lat, coords.lng]}
            radius={radius}
            pathOptions={{
              fillColor: "#ef4444",
              fillOpacity: 0.8,
              color: "#ffffff",
              weight: 2,
            }}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1.5 text-xs">
                <p className="text-sm font-bold">{cp.name}</p>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Throughput</span>
                  <span className="font-medium">
                    {fmtNumber(cp.throughput_mbd)} mbd
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Seaborne Share</span>
                  <span className="font-medium">
                    {fmtPct(cp.share_of_seaborne_pct, 0)}
                  </span>
                </div>
                {cp.alternative_route && (
                  <div>
                    <span className="text-muted-foreground">Alt: </span>
                    <span>{cp.alternative_route}</span>
                    {cp.alternative_added_days && (
                      <span className="text-muted-foreground">
                        {" "}
                        (+{cp.alternative_added_days}d)
                      </span>
                    )}
                  </div>
                )}
                {linked.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {linked.map((s) => (
                      <span key={s.id} className="inline-flex items-center gap-1">
                        <LikelihoodBadge
                          tier={s.likelihood_tier}
                          rationale={s.likelihood_rationale}
                          updatedAt={s.likelihood_updated_at}
                          size="xs"
                        />
                        <span className="text-[9px] text-muted-foreground">{s.name}</span>
                      </span>
                    ))}
                  </div>
                )}
                {cp.recent_disruptions.length > 0 && (
                  <div className="border-border border-t pt-1">
                    <p className="text-muted-foreground mb-0.5 text-[10px]">
                      Recent Disruptions
                    </p>
                    <ul className="text-muted-foreground space-y-0.5 text-[10px]">
                      {cp.recent_disruptions.slice(0, 3).map((d, i) => (
                        <li key={i} className="ml-3 list-disc">
                          {d}
                        </li>
                      ))}
                    </ul>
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
