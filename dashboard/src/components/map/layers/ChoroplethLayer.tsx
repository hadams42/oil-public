import { useMemo } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import type { Layer, PathOptions } from "leaflet";
import type { ChoroplethMode } from "@/types";
import {
  countriesGeo,
  geoCoordinates,
  alignments,
  riskMetrics,
  consumers,
  producers,
} from "@/data";
import { ALIGNMENT_COLORS, HHI_TIER_COLORS, hexWithAlpha } from "@/lib/colors";

interface Props {
  mode: ChoroplethMode;
  onEntityClick?: (entity: string) => void;
}

const CHOROPLETH_PANE = "choroplethPane";
const CHOROPLETH_PANE_Z = "150";

const DEFAULT_STYLE: PathOptions = {
  fillColor: "#6b7280",
  fillOpacity: 0.35,
  weight: 1,
  color: "#ffffff",
  opacity: 0.5,
  pane: CHOROPLETH_PANE,
};

function ringCrossesAntimeridian(ring: GeoJSON.Position[]): boolean {
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) return true;
  }
  return false;
}

function splitRingAtAntimeridian(
  ring: GeoJSON.Position[],
): { east: GeoJSON.Position[][]; west: GeoJSON.Position[][] } {
  const east: GeoJSON.Position[] = [];
  const west: GeoJSON.Position[] = [];

  for (let i = 0; i < ring.length; i++) {
    const pt = ring[i];
    const prev = i > 0 ? ring[i - 1] : null;

    if (prev && Math.abs(pt[0] - prev[0]) > 180) {
      const lonA = prev[0];
      const latA = prev[1];
      const lonB = pt[0];
      const latB = pt[1];

      const absA = Math.abs(lonA);
      const absB = Math.abs(lonB);

      let crossLat: number;
      if (absA >= 180 && absB >= 180) {
        crossLat = (latA + latB) / 2;
      } else if (absA >= 180) {
        crossLat = latA;
      } else if (absB >= 180) {
        crossLat = latB;
      } else {
        const dLon =
          lonB > lonA ? lonB - 360 - lonA : lonB + 360 - lonA;
        const t = (180 - absA) / Math.abs(dLon);
        crossLat = latA + t * (latB - latA);
      }

      if (lonA > 0) {
        east.push([180, crossLat]);
        west.push([-180, crossLat]);
      } else {
        west.push([-180, crossLat]);
        east.push([180, crossLat]);
      }
    }

    if (pt[0] >= 0) east.push(pt);
    else west.push(pt);
  }

  const eastRings = east.length >= 3 ? [closeRing(east)] : [];
  const westRings = west.length >= 3 ? [closeRing(west)] : [];
  return { east: eastRings, west: westRings };
}

function closeRing(ring: GeoJSON.Position[]): GeoJSON.Position[] {
  if (
    ring.length > 0 &&
    (ring[0][0] !== ring[ring.length - 1][0] ||
      ring[0][1] !== ring[ring.length - 1][1])
  ) {
    return [...ring, ring[0]];
  }
  return ring;
}

function fixAntimeridianFeature(
  feature: GeoJSON.Feature,
): GeoJSON.Feature[] {
  const geom = feature.geometry;

  if (geom.type === "Polygon") {
    const outerRing = geom.coordinates[0];
    if (!ringCrossesAntimeridian(outerRing)) return [feature];

    const { east, west } = splitRingAtAntimeridian(outerRing);
    const polys = [...east, ...west]
      .filter((r) => r.length >= 4)
      .map((r) => [r]);
    if (polys.length === 0) return [feature];

    return [
      {
        ...feature,
        geometry: { type: "MultiPolygon", coordinates: polys },
      },
    ];
  }

  if (geom.type === "MultiPolygon") {
    const newPolys: GeoJSON.Position[][][] = [];
    let changed = false;

    for (const poly of geom.coordinates) {
      const outerRing = poly[0];
      if (!ringCrossesAntimeridian(outerRing)) {
        newPolys.push(poly);
        continue;
      }
      changed = true;
      const { east, west } = splitRingAtAntimeridian(outerRing);
      for (const r of [...east, ...west]) {
        if (r.length >= 4) newPolys.push([r]);
      }
    }

    if (!changed) return [feature];
    return [
      {
        ...feature,
        geometry: { type: "MultiPolygon", coordinates: newPolys },
      },
    ];
  }

  return [feature];
}

const fixedGeo: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: countriesGeo.features.flatMap(fixAntimeridianFeature),
};

function isoToEntity(iso3: string): string | null {
  for (const [name, geo] of Object.entries(geoCoordinates.entities)) {
    if (geo.iso === iso3) return name;
    if (geo.members?.includes(iso3)) return name;
  }
  return null;
}

function getAlignmentColor(entity: string): string {
  const entry = alignments.find((a) => a.entity === entity);
  if (!entry) return "#6b7280";
  return ALIGNMENT_COLORS[entry.alignment] ?? "#6b7280";
}

function getRiskColor(entity: string): string {
  const metrics = riskMetrics.per_consumer[entity];
  if (!metrics) return "#6b7280";
  return HHI_TIER_COLORS[metrics.hhi.tier] ?? "#6b7280";
}

function getProductionColor(entity: string): string {
  const producer = producers.find((p) => p.country === entity);
  if (!producer) return "rgba(30,41,59,0.06)";
  const max = Math.max(...producers.map((p) => p.oilProduction));
  const ratio = producer.oilProduction / max;
  const alpha = 0.15 + ratio * 0.75;
  return hexWithAlpha("#3b82f6", alpha);
}

function getConsumptionColor(entity: string): string {
  const consumer = consumers.find((c) => c.country === entity);
  if (!consumer) return "rgba(30,41,59,0.06)";
  const max = Math.max(...consumers.map((c) => c.consumption_mbd));
  const ratio = consumer.consumption_mbd / max;
  const alpha = 0.15 + ratio * 0.75;
  return hexWithAlpha("#8b5cf6", alpha);
}

const COLOR_FNS: Record<ChoroplethMode, (entity: string) => string> = {
  alignment: getAlignmentColor,
  risk: getRiskColor,
  production: getProductionColor,
  consumption: getConsumptionColor,
};

function ensureChoroplethPane(map: L.Map) {
  if (!map.getPane(CHOROPLETH_PANE)) {
    const pane = map.createPane(CHOROPLETH_PANE);
    pane.style.zIndex = CHOROPLETH_PANE_Z;
  }
}

export function ChoroplethLayer({ mode, onEntityClick }: Props) {
  const map = useMap();
  ensureChoroplethPane(map);

  const styleFeature = useMemo(() => {
    const colorFn = COLOR_FNS[mode];
    return (feature: GeoJSON.Feature | undefined): PathOptions => {
      const iso3 = feature?.properties?.ISO_A3 as string | undefined;
      if (!iso3) return DEFAULT_STYLE;

      const entity = isoToEntity(iso3);
      if (!entity) return DEFAULT_STYLE;

      return {
        fillColor: colorFn(entity),
        fillOpacity: 1.0,
        weight: 1,
        color: "#ffffff",
        opacity: 0.8,
        pane: CHOROPLETH_PANE,
      };
    };
  }, [mode]);

  const onEachFeature = useMemo(() => {
    return (feature: GeoJSON.Feature, layer: Layer) => {
      const iso3 = feature.properties?.ISO_A3 as string | undefined;
      if (!iso3) return;
      const entity = isoToEntity(iso3);
      if (!entity) return;

      layer.on("click", () => onEntityClick?.(entity));
    };
  }, [onEntityClick]);

  if (!fixedGeo.features.length) return null;

  return (
    <GeoJSON
      key={mode}
      data={fixedGeo}
      style={styleFeature}
      onEachFeature={onEachFeature}
      pane={CHOROPLETH_PANE}
    />
  );
}
