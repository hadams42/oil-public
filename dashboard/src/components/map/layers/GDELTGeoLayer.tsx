import { useMemo } from "react";
import { CircleMarker, Popup } from "react-leaflet";
import { Badge } from "@/components/ui/badge";
import { SIGNAL_LEVEL_COLORS } from "@/lib/colors";
import { gdeltGeo, signals } from "@/data";
import type { GdeltGeoPoint } from "@/types";

interface Props {
  queryFilter: string | null;
}

const GENERAL_COLOR = "#3b82f6";

function getQueryColor(queryId: string): string {
  if (queryId === "general_oil_disruption") return GENERAL_COLOR;
  const signal = signals.signals.find((s) => s.scenarioId === queryId);
  if (signal) return SIGNAL_LEVEL_COLORS[signal.signalLevel] ?? "#6b7280";
  return "#6b7280";
}

function getQueryLabel(queryId: string): string {
  const layer = gdeltGeo.layers.find((l) => l.queryId === queryId);
  return layer?.queryLabel ?? queryId;
}

export function GDELTGeoLayer({ queryFilter }: Props) {
  const visiblePoints = useMemo(() => {
    const result: Array<{ point: GdeltGeoPoint; queryId: string }> = [];

    for (const layer of gdeltGeo.layers) {
      if (
        queryFilter &&
        layer.queryId !== queryFilter &&
        layer.queryId !== "general_oil_disruption"
      ) {
        continue;
      }
      for (const point of layer.points) {
        result.push({ point, queryId: layer.queryId });
      }
    }

    return result;
  }, [queryFilter]);

  if (visiblePoints.length === 0) return null;

  return (
    <>
      {visiblePoints.map(({ point, queryId }, i) => {
        const radius = Math.max(4, Math.log2(point.count + 1) * 3);
        const color = getQueryColor(queryId);

        return (
          <CircleMarker
            key={`${queryId}-${i}`}
            center={[point.lat, point.lng]}
            radius={radius}
            pathOptions={{
              fillColor: color,
              fillOpacity: 0.7,
              color,
              weight: 1,
              opacity: 1,
            }}
          >
            <Popup>
              <div className="min-w-[220px] max-w-[300px] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{point.name}</p>
                  <Badge
                    variant="outline"
                    className="shrink-0 border-current px-1 py-0 text-[9px]"
                    style={{ color }}
                  >
                    {point.count} mentions
                  </Badge>
                </div>

                <p className="text-[10px] text-muted-foreground">
                  {getQueryLabel(queryId)}
                </p>

                {point.articles.length > 0 && (
                  <div className="space-y-1.5 border-t border-border pt-1">
                    {point.articles.map((article, j) => (
                      <div key={j} className="flex gap-2">
                        {article.image && (
                          <img
                            src={article.image}
                            alt=""
                            className="h-10 w-14 shrink-0 rounded object-cover"
                            loading="lazy"
                          />
                        )}
                        <div className="min-w-0">
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="line-clamp-2 text-[11px] font-medium leading-tight hover:underline"
                          >
                            {article.title}
                          </a>
                          <p className="text-[9px] text-muted-foreground">
                            {article.domain}
                            {article.date && ` · ${article.date}`}
                          </p>
                        </div>
                      </div>
                    ))}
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
