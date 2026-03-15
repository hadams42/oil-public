export const GLOSSARY: Record<string, string> = {
  hhi:
    "Herfindahl-Hirschman Index — measures supply concentration. Higher values mean greater dependence on fewer suppliers. Above 2,500 is highly concentrated.",
  criticalConcentration:
    "Consumers whose HHI exceeds 5,000, indicating extreme single-source dependency and elevated supply risk.",
  spareCapacity:
    "Global unused production capacity that could be brought online quickly to offset sudden supply disruptions.",
  strategicReserves:
    "Government-held oil stockpiles (e.g. the US Strategic Petroleum Reserve) measured in billion barrels, available as an emergency buffer.",
  highLikelihood:
    "Disruption scenarios assessed as having a high probability of occurring within the analysis timeframe.",
  blendedRiskScore:
    "Composite score combining 60% HHI supply-concentration risk and 40% geopolitical-alignment risk, on a 0–100 scale.",
  alignmentRisk:
    "Risk arising from dependence on oil suppliers whose geopolitical alignment differs from or opposes the consumer's interests.",
  leverageRatio:
    "Consumer dependency % divided by producer export share %. Values above 1 indicate the producer holds bargaining leverage over the consumer.",
  consumerDependency:
    "The share of a consumer's total oil imports that come from a single producer — higher values mean greater vulnerability to that supplier.",
  producerExportShare:
    "The share of a producer's total exports going to a single consumer — higher values mean the producer also depends on that buyer.",
  throughput:
    "Volume of oil flowing through a chokepoint, measured in million barrels per day (mbd).",
  seaborneShare:
    "Percentage of all global seaborne oil trade that passes through this chokepoint.",
  chokepointDependency:
    "How much of each consumer's oil supply transits through specific maritime chokepoints such as the Strait of Hormuz or Malacca.",
  supplyAtRisk:
    "Total volume of oil supply (mbd) that would be disrupted if the selected scenario materialises.",
  priceImpact:
    "Estimated percentage increase in crude oil prices triggered by the disruption scenario.",
  reserveAdequacy:
    "Number of days a country can sustain its current oil consumption using strategic reserves alone, without any imports.",
  oilIntensity:
    "Barrels of oil equivalent consumed per $1,000 of GDP — a higher value means the economy is more dependent on oil.",
  evSalesShare:
    "Percentage of new vehicle sales that are battery-electric or plug-in hybrid, indicating the pace of demand-side energy transition.",
  evFleetShare:
    "Percentage of the total vehicle fleet that is electric — reflects cumulative transition progress rather than current sales momentum.",
  renewableElectricity:
    "Share of a country's electricity generated from renewable sources, reducing reliance on oil for power generation.",
  priceSensitivity:
    "Estimated GDP impact for every $10/barrel increase in crude oil prices — measures how vulnerable an economy is to oil price shocks.",
  lngSubstitution:
    "Potential to replace oil with liquefied natural gas (LNG) in power generation and industrial processes, providing a demand-side hedge.",
  refineryUtilization:
    "How fully a country's oil refining capacity is being used. High utilization limits the ability to ramp up domestic fuel production.",
  flowThreshold:
    "Minimum trade-flow percentage required for an edge to appear on the graph. Increase to hide minor trade links and simplify the view.",
  colorMode:
    "Determines what metric is used to colour nodes and edges: geopolitical alignment, HHI tier, scenario impact, or political stability.",
  scenarioOverlay:
    "Highlights trade routes that would be disrupted under a specific scenario, with affected edges shown in red.",
  alignmentFilter:
    "Show or hide countries by their geopolitical-alignment category to focus the network on specific blocs.",
  choroplethMode:
    "Controls how countries are shaded on the map: by geopolitical alignment, HHI concentration risk, oil production volume, or consumption volume.",
  oilIntensityVsAlignment:
    "Plots each consumer's economic oil dependency against its geopolitical alignment risk — top-right corner means high vulnerability on both axes.",
  energyTransition:
    "Key indicators of how quickly each country is reducing its structural dependence on oil through electrification, renewables, and efficiency.",
  reserveRanking:
    "Countries ranked by days of consumption their strategic reserves can cover. Red line = 30 days (critical), yellow = 60 days (caution).",
  tradeRouteLayer:
    "Maritime shipping routes and pipeline corridors connecting oil producers to consumers, with line thickness proportional to trade volume.",
  reserveBubbles:
    "Circles sized by each consumer's strategic reserve coverage in days — larger circles mean more buffer against supply disruptions.",
  gdeltGeoLayer:
    "Geocoded news headlines from the GDELT GEO 2.0 API, plotted at the locations mentioned in global news coverage related to oil supply scenarios. Marker size reflects mention frequency; click for article headlines.",
  gdeltQueryFilter:
    "Filter GDELT geocoded headlines by scenario query. 'All' shows points from all 9 queries; selecting a specific scenario shows only headlines related to that disruption risk.",
  gdeltGeneralQuery:
    "A catch-all GDELT query covering broad oil supply disruption keywords (embargo, sanctions, pipeline attack, tanker attack, OPEC cut) not tied to a specific scenario.",
  datasetScope:
    "Coverage: 17 modeled consumers (~76% of world oil consumption) and 9 named producer regions (~86% of world production). 'MENA ex-Iran' and 'Other' are excluded from the trade matrix as self-sufficient or aggregate categories. EEA, Russo-Kazakh, and MENA ex-Iran are multi-country aggregates. Some bilateral trade data is approximate where granular sources are paywalled; best-available public data was used. GDELT signals reflect media attention volume, not verified events.",
};
