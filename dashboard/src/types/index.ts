export type AlignmentCategory =
  | "Western Alliance"
  | "Western-Leaning"
  | "Non-Aligned"
  | "Swing"
  | "Chinese Sphere"
  | "Russian Sphere"
  | "Sanctioned";

export interface Consumer {
  rank: number;
  country: string;
  consumption_mbd: number;
  world_share: number;
  cumulative_share: number;
  self_produced_pct: number;
}

export interface Producer {
  rank: number;
  country: string;
  oilProduction: number;
  shareOfWorld: number;
  cumulativeShare: number;
}

export interface AlignmentEntry {
  entity: string;
  alignment: AlignmentCategory;
  color: string;
  basis: string;
}

export interface TradeMatrixRow {
  consumer: string;
  consumption_mbd: number;
  supply_pct: Record<string, number>;
}

export interface TradeMatrixMetadata {
  description: string;
  unit: string;
  year: number;
  sources: string[];
}

export interface TradeMatrix {
  metadata: TradeMatrixMetadata;
  producers: string[];
  matrix: TradeMatrixRow[];
}

export interface ChokepointProfile {
  name: string;
  throughput_mbd: number;
  share_of_seaborne_pct: number;
  alternative_route: string | null;
  alternative_added_days: number | null;
  recent_disruptions: string[];
}

export interface ChokepointRoute {
  producer: string;
  consumer: string;
  supply_pct: number;
  transport_mode: "tanker" | "pipeline" | "mixed";
  primary_route_chokepoints: string[];
  alternative_route_chokepoints: string[];
}

export interface ChokepointsData {
  metadata: Record<string, unknown>;
  profiles: ChokepointProfile[];
  routes: ChokepointRoute[];
}

export type LikelihoodTier = "Low" | "Moderate" | "High" | "Active";

export interface Scenario {
  id: string;
  name: string;
  description: string;
  trigger_type: "chokepoint" | "producer";
  affected_chokepoints: string[];
  affected_producers: string[];
  supply_reduction_pct: number;
  duration_months: number;
  price_impact_pct: number;
  historical_precedent: string;
  likelihood_tier: LikelihoodTier;
  likelihood_rationale?: string;
  likelihood_updated_at?: string;
}

export interface ReserveEntry {
  country: string;
  spr_million_barrels: number;
  commercial_stocks_million_barrels: number;
  total_stocks_million_barrels: number;
  days_of_net_import_cover: number | null;
  days_of_total_consumption_cover: number;
  iea_member: boolean;
  notes: string;
}

export interface ProducerStability {
  country: string;
  production_mbd: number;
  stability_score: number;
  stability_tier: "Stable" | "Moderate" | "Fragile" | "Critical";
  fragile_states_index_range: string;
  governance_percentile_range: string;
  key_risks: string[];
  production_disruption_history: string;
  spare_capacity_mbd: number;
  notes: string;
}

export interface PriceSensitivity {
  country: string;
  gdp_trillion_usd: number;
  oil_import_bill_billion_usd: number;
  oil_import_bill_pct_gdp: number;
  gdp_impact_per_10usd_bbl_pct: number;
  net_importer: boolean;
  notes: string;
}

export interface EnergyTransition {
  country: string;
  ev_share_new_sales_pct: number;
  ev_share_fleet_pct: number;
  renewable_electricity_pct: number;
  oil_intensity_boe_per_1000usd_gdp: number;
  oil_intensity_5yr_trend: "declining" | "stable" | "rising";
  refinery_capacity_utilization_pct: number;
  lng_substitution_potential: "low" | "moderate" | "high";
  notes: string;
}

export interface HHI {
  value: number;
  tier: "Unconcentrated" | "Moderate" | "Concentrated" | "Critical";
}

export interface AlignmentRisk {
  composite_score: number;
  pct_western_alliance: number;
  pct_western_leaning: number;
  pct_non_aligned: number;
  pct_swing: number;
  pct_chinese_sphere: number;
  pct_russian_sphere: number;
  pct_sanctioned: number;
}

export interface ScenarioImpact {
  disrupted_supply_pct: number;
  remaining_supply_pct: number;
  at_risk_mbd: number;
  days_of_reserve_cover: number | null;
}

export interface ConsumerRiskMetrics {
  consumption_mbd: number;
  hhi: HHI;
  alignment_risk: AlignmentRisk;
  scenario_impacts: Record<string, ScenarioImpact>;
}

export interface PairMetrics {
  producer: string;
  consumer: string;
  flow_mbd: number;
  consumer_dependency_pct: number;
  producer_export_share_pct: number;
  leverage_ratio: number;
}

export interface ScenarioSummary {
  name: string;
  global_supply_at_risk_mbd: number;
  most_affected_consumers: string[];
  price_impact_pct: number;
  duration_months: number;
  likelihood_tier: LikelihoodTier;
  likelihood_rationale?: string;
  likelihood_updated_at?: string;
}

export interface GlobalMetrics {
  total_spare_capacity_mbd: number;
  total_strategic_reserves_billion_barrels: number;
  average_hhi: number;
  consumers_in_critical_concentration: string[];
}

export interface RiskMetrics {
  metadata: Record<string, unknown>;
  per_consumer: Record<string, ConsumerRiskMetrics>;
  per_pair: PairMetrics[];
  per_scenario: Record<string, ScenarioSummary>;
  global: GlobalMetrics;
}

export interface SignalHeadline {
  title: string;
  url: string;
  date: string;
  domain: string;
}

export type SignalLevel = "baseline" | "elevated" | "high" | "critical";

export interface ScenarioSignal {
  scenarioId: string;
  signalLevel: SignalLevel;
  volumeAnomaly: number;
  articleCount14d: number;
  articleCountRecent: number;
  topHeadlines: SignalHeadline[];
  fetchedAt: string;
}

export interface SignalsData {
  metadata: {
    fetchedAt: string;
    source: string;
    windowDays: number;
  };
  signals: ScenarioSignal[];
}

// --- Geo / Map types ---

export interface GeoEntity {
  lat: number;
  lng: number;
  iso: string | null;
  iso2: string | null;
  members?: string[];
}

export interface GeoChokepoint {
  lat: number;
  lng: number;
}

export interface GeoPipeline {
  waypoints: [number, number][];
  capacity_mbd: number;
  operator: string;
  countries?: string[];
  status?: "active" | "reduced" | "shut-in";
}

export interface ShippingRoute {
  producer: string;
  consumer: string;
  waypoints: [number, number][];
}

export interface GeoCoordinates {
  entities: Record<string, GeoEntity>;
  chokepoints: Record<string, GeoChokepoint>;
  pipelines: Record<string, GeoPipeline>;
}

export interface ShippingRoutesData {
  routes: ShippingRoute[];
}

export type ChoroplethMode = "alignment" | "risk" | "production" | "consumption";

export type MapLayerId =
  | "choropleth"
  | "tradeRoutes"
  | "chokepoints"
  | "pipelines"
  | "reserves"
  | "gdeltGeo"
  | "scenarioOverlay";

export interface GdeltGeoArticle {
  title: string;
  url: string;
  date: string;
  domain: string;
  image: string | null;
}

export interface GdeltGeoPoint {
  lat: number;
  lng: number;
  name: string;
  count: number;
  articles: GdeltGeoArticle[];
}

export interface GdeltGeoLayer {
  queryId: string;
  queryLabel: string;
  query: string;
  pointCount: number;
  points: GdeltGeoPoint[];
}

export interface GdeltGeoData {
  metadata: {
    fetchedAt: string;
    source: string;
    windowDays: number;
    queries: number;
  };
  layers: GdeltGeoLayer[];
}
