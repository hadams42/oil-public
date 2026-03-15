export interface ScenarioQuery {
  scenarioId: string;
  /** Keywords to match (case-insensitive) against GKG record text fields */
  keywords: string[];
  /** Optional explicit GDELT query string (built from keywords if omitted) */
  query?: string;
  locationFips: string[];
}

export const scenarioQueries: ScenarioQuery[] = [
  {
    scenarioId: "hormuz_closure",
    keywords: [
      "strait of hormuz",
      "hormuz blockade",
      "iran strait",
      "hormuz tanker",
    ],
    locationFips: ["IR", "AE"],
  },
  {
    scenarioId: "malacca_disruption",
    keywords: [
      "strait of malacca",
      "malacca piracy",
      "south china sea tanker",
    ],
    locationFips: ["MY", "SN", "ID"],
  },
  {
    scenarioId: "russian_sanctions_enforcement",
    keywords: [
      "russia oil sanctions",
      "russian crude embargo",
      "price cap enforcement",
      "russia oil ban",
    ],
    locationFips: ["RS"],
  },
  {
    scenarioId: "abqaiq_attack",
    keywords: [
      "saudi arabia attack",
      "abqaiq",
      "saudi aramco drone",
      "saudi aramco missile",
    ],
    locationFips: ["SA"],
  },
  {
    scenarioId: "red_sea_blockade",
    keywords: [
      "red sea attack",
      "bab el-mandeb",
      "houthi ship",
      "houthi tanker",
    ],
    locationFips: ["YM", "ER"],
  },
  {
    scenarioId: "iran_shutdown",
    keywords: [
      "iran sanctions oil",
      "iran nuclear sanctions",
      "iran oil exports",
    ],
    locationFips: ["IR"],
  },
  {
    scenarioId: "suez_closure",
    keywords: [
      "suez canal blocked",
      "suez canal closure",
      "suez canal disruption",
      "suez canal grounding",
    ],
    locationFips: ["EG"],
  },
  {
    scenarioId: "venezuelan_collapse",
    keywords: [
      "venezuela oil crisis",
      "venezuela collapse",
      "pdvsa",
      "venezuela sanctions",
    ],
    locationFips: ["VE"],
  },
  {
    scenarioId: "general_oil_disruption",
    keywords: [
      "oil supply disruption",
      "oil supply crisis",
      "oil embargo",
      "opec cut",
      "oil pipeline attack",
      "tanker attack",
      "oil sanctions",
    ],
    query:
      '"oil supply disruption" OR "oil supply crisis" OR "oil embargo" OR "OPEC cut" OR "oil pipeline attack" OR "tanker attack" OR "oil sanctions"',
    locationFips: [],
  },
];

export const generalOilQuery = scenarioQueries.find(
  (q) => q.scenarioId === "general_oil_disruption",
)!;
