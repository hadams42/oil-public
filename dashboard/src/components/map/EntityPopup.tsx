import { Popup } from "react-leaflet";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import { fmtNumber, fmtPct, fmtMbd } from "@/lib/format";
import { ALIGNMENT_COLORS, HHI_TIER_COLORS } from "@/lib/colors";
import {
  alignments,
  riskMetrics,
  consumers,
  producers,
  stability,
  geoCoordinates,
} from "@/data";
import type { LatLngExpression } from "leaflet";

interface Props {
  entity: string;
  onClose: () => void;
}

export function EntityPopup({ entity, onClose }: Props) {
  const geo = geoCoordinates.entities[entity];
  if (!geo) return null;

  const position: LatLngExpression = [geo.lat, geo.lng];
  const alignment = alignments.find((a) => a.entity === entity);
  const risk = riskMetrics.per_consumer[entity];
  const consumer = consumers.find((c) => c.country === entity);
  const producer = producers.find((p) => p.country === entity);
  const stab = stability.find((s) => s.country === entity);

  return (
    <Popup position={position} eventHandlers={{ remove: onClose }}>
      <div className="min-w-[200px] space-y-2 text-xs">
        <p className="text-sm font-bold">{entity}</p>

        {alignment && (
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: ALIGNMENT_COLORS[alignment.alignment] }}
            />
            <span className="text-muted-foreground">
              {alignment.alignment}
            </span>
          </div>
        )}

        {consumer && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Consumption</span>
            <span className="font-medium">
              {fmtMbd(consumer.consumption_mbd)}
            </span>
          </div>
        )}

        {consumer && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Self-produced</span>
            <span className="font-medium">
              {fmtPct(consumer.self_produced_pct)}
            </span>
          </div>
        )}

        {risk && (
          <>
            <div className="flex justify-between">
              <span className="text-muted-foreground">HHI</span>
              <span className="flex items-center gap-1.5">
                <span className="font-medium">
                  {fmtNumber(risk.hhi.value, 0)}
                </span>
                <Badge
                  variant="outline"
                  className="px-1 py-0 text-[9px] border-current"
                  style={{ color: HHI_TIER_COLORS[risk.hhi.tier] }}
                >
                  {risk.hhi.tier}
                </Badge>
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Alignment Risk</span>
              <span className="font-medium">
                {fmtNumber(risk.alignment_risk.composite_score)}
              </span>
            </div>
          </>
        )}

        {producer && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Production</span>
            <span className="font-medium">
              {fmtMbd(producer.oilProduction)}
            </span>
          </div>
        )}

        {stab && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Stability</span>
            <span className="font-medium">{stab.stability_tier}</span>
          </div>
        )}

        <Link to={`/country/${encodeURIComponent(entity)}`}>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 w-full gap-1.5 text-xs dark:hover:bg-accent"
          >
            <ExternalLink className="h-3 w-3" />
            View Profile
          </Button>
        </Link>
      </div>
    </Popup>
  );
}
