import type {
  Consumer,
  Producer,
  AlignmentEntry,
  TradeMatrix,
  ChokepointsData,
  Scenario,
  ReserveEntry,
  ProducerStability,
  PriceSensitivity,
  EnergyTransition,
  RiskMetrics,
  SignalsData,
} from "@/types";

import _consumers from "./consumers.json";
import _producers from "./producers.json";
import _alignments from "./alignments.json";
import _tradeMatrix from "./trade_matrix.json";
import _chokepoints from "./chokepoints.json";
import _scenarios from "./scenarios.json";
import _reserves from "./strategic_reserves.json";
import _stability from "./producer_stability.json";
import _priceSens from "./price_sensitivity.json";
import _transition from "./energy_transition.json";
import _riskMetrics from "./risk_metrics.json";
import _signals from "./signals.json";

export const consumers = _consumers as Consumer[];
export const producers = _producers as Producer[];
export const alignments = (_alignments as Record<string, unknown>).entities as AlignmentEntry[];
export const tradeMatrix = _tradeMatrix as unknown as TradeMatrix;
export const chokepoints = _chokepoints as unknown as ChokepointsData;
export const scenarios = (_scenarios as Record<string, unknown>).scenarios as Scenario[];
export const scenarioMeta = (_scenarios as Record<string, unknown>).metadata as {
  year: number;
  sources: string[];
};
export const reserves = (_reserves as Record<string, unknown>).reserves as ReserveEntry[];
export const stability = (_stability as Record<string, unknown>).producers as ProducerStability[];
export const priceSensitivity = (_priceSens as Record<string, unknown>).consumers as PriceSensitivity[];
export const energyTransition = (_transition as Record<string, unknown>).consumers as EnergyTransition[];
export const riskMetrics = _riskMetrics as unknown as RiskMetrics;
export const signals = _signals as unknown as SignalsData;

import type { GdeltGeoData, GeoCoordinates, ShippingRoutesData } from "@/types";
import _gdeltGeo from "./gdelt-geo.json";
import _geoCoordinates from "./geo-coordinates.json";
import _countriesGeo from "./countries-simplified.json";
import _shippingRoutes from "./shipping-routes.json";

export const geoCoordinates = _geoCoordinates as unknown as GeoCoordinates;
export const countriesGeo = _countriesGeo as GeoJSON.FeatureCollection;
export const shippingRoutes = _shippingRoutes as unknown as ShippingRoutesData;
export const gdeltGeo = _gdeltGeo as unknown as GdeltGeoData;
