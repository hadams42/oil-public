#!/usr/bin/env python3
"""Compute geopolitical risk metrics from oil trade and reference data.

Reads all data files in data/, computes derived metrics (HHI, alignment risk,
bilateral dependency asymmetry, scenario impacts), and outputs a consolidated
data/risk_metrics.json.

Usage:
    python compute_risk_metrics.py
"""

import json
import os
from datetime import datetime, timezone

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "data")
OUTPUT_FILE = os.path.join(DATA_DIR, "risk_metrics.json")

ALIGNMENT_WEIGHTS = {
    "Western Alliance": 0.0,
    "Western-Leaning": 0.10,
    "Non-Aligned": 0.40,
    "Swing": 0.65,
    "Chinese Sphere": 0.75,
    "Russian Sphere": 0.85,
    "Sanctioned": 1.0,
}

OTHER_PRODUCER_ALIGNMENT = "Non-Aligned"

FLOW_THRESHOLD_PCT = 2.0

HHI_TIERS = [
    (1500, "Unconcentrated"),
    (2500, "Moderate"),
    (5000, "Concentrated"),
    (float("inf"), "Critical"),
]


# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

def _load_json(filename):
    path = os.path.join(DATA_DIR, filename)
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_all():
    return {
        "trade_matrix": _load_json("trade_matrix.json"),
        "producers": _load_json("producers.json"),
        "consumers": _load_json("consumers.json"),
        "alignments": _load_json("alignments.json"),
        "chokepoints": _load_json("chokepoints.json"),
        "reserves": _load_json("strategic_reserves.json"),
        "stability": _load_json("producer_stability.json"),
        "scenarios": _load_json("scenarios.json"),
        "price_sensitivity": _load_json("price_sensitivity.json"),
        "energy_transition": _load_json("energy_transition.json"),
    }


# ---------------------------------------------------------------------------
# Tier 1: HHI supply concentration
# ---------------------------------------------------------------------------

def _hhi_tier(value):
    for threshold, label in HHI_TIERS:
        if value < threshold:
            return label
    return "Critical"


def compute_hhi(matrix):
    """Herfindahl-Hirschman Index per consumer (includes self-supply)."""
    results = {}
    for row in matrix["matrix"]:
        hhi = sum(pct ** 2 for pct in row["supply_pct"].values() if pct > 0)
        results[row["consumer"]] = {"value": round(hhi), "tier": _hhi_tier(hhi)}
    return results


# ---------------------------------------------------------------------------
# Tier 1: Alignment-weighted risk exposure
# ---------------------------------------------------------------------------

def _build_alignment_lookup(alignments):
    lookup = {e["entity"]: e["alignment"] for e in alignments}
    lookup.setdefault("Other", OTHER_PRODUCER_ALIGNMENT)
    return lookup


def compute_alignment_risk(matrix, alignments):
    """Per-consumer alignment breakdown and composite risk score (0-100)."""
    alignment_of = _build_alignment_lookup(alignments)
    categories = list(ALIGNMENT_WEIGHTS)

    results = {}
    for row in matrix["matrix"]:
        breakdown = {cat: 0.0 for cat in categories}
        for producer, pct in row["supply_pct"].items():
            if pct <= 0:
                continue
            cat = alignment_of.get(producer, OTHER_PRODUCER_ALIGNMENT)
            breakdown[cat] += pct

        composite = sum(breakdown[c] * ALIGNMENT_WEIGHTS[c] for c in categories)

        entry = {"composite_score": round(composite, 1)}
        for cat in categories:
            key = "pct_" + cat.lower().replace(" ", "_").replace("-", "_")
            entry[key] = round(breakdown[cat], 1)
        results[row["consumer"]] = entry
    return results


# ---------------------------------------------------------------------------
# Tier 1: Bilateral dependency asymmetry
# ---------------------------------------------------------------------------

def compute_bilateral_asymmetry(matrix):
    """Per-pair leverage metrics for all flows >= FLOW_THRESHOLD_PCT."""
    producer_names = matrix["producers"]
    total_flow = {p: 0.0 for p in producer_names}
    domestic_flow = {p: 0.0 for p in producer_names}

    for row in matrix["matrix"]:
        consumption = row["consumption_mbd"]
        for producer, pct in row["supply_pct"].items():
            if pct <= 0:
                continue
            mbd = pct / 100.0 * consumption
            total_flow[producer] += mbd
            if producer == row["consumer"]:
                domestic_flow[producer] += mbd

    exports_mbd = {p: total_flow[p] - domestic_flow[p] for p in producer_names}

    pairs = []
    for row in matrix["matrix"]:
        consumption = row["consumption_mbd"]
        consumer = row["consumer"]
        for producer, pct in row["supply_pct"].items():
            if pct < FLOW_THRESHOLD_PCT or producer == consumer:
                continue
            flow = pct / 100.0 * consumption
            exp = exports_mbd.get(producer, 0)
            export_share = (flow / exp * 100.0) if exp > 0 else 0.0
            leverage = pct / max(export_share, 0.1)
            pairs.append({
                "producer": producer,
                "consumer": consumer,
                "flow_mbd": round(flow, 2),
                "consumer_dependency_pct": pct,
                "producer_export_share_pct": round(export_share, 1),
                "leverage_ratio": round(leverage, 2),
            })
    return pairs


# ---------------------------------------------------------------------------
# Scenario engine
# ---------------------------------------------------------------------------

def compute_scenario_impacts(matrix, chokepoints, scenarios, reserves):
    """For each scenario, compute per-consumer disrupted supply and reserve cover."""

    route_cps = {}
    for r in chokepoints["routes"]:
        route_cps[(r["producer"], r["consumer"])] = set(r["primary_route_chokepoints"])

    reserves_by = {r["country"]: r for r in reserves["reserves"]}

    per_consumer = {}
    per_scenario = {}

    for sc in scenarios["scenarios"]:
        sid = sc["id"]
        affected_cps = set(sc.get("affected_chokepoints") or [])
        affected_prod = set(sc.get("affected_producers") or [])
        reduction = sc["supply_reduction_pct"]
        trigger = sc["trigger_type"]
        total_at_risk = 0.0

        consumer_results = {}
        for row in matrix["matrix"]:
            consumer = row["consumer"]
            consumption = row["consumption_mbd"]
            disrupted = 0.0

            for producer, pct in row["supply_pct"].items():
                if pct <= 0 or producer == consumer:
                    continue
                hit = False
                if trigger == "chokepoint":
                    rcp = route_cps.get((producer, consumer), set())
                    if rcp & affected_cps:
                        hit = True
                elif trigger == "producer":
                    if producer in affected_prod:
                        hit = True
                if hit:
                    disrupted += pct * (reduction / 100.0)

            disrupted = min(disrupted, 100.0)
            remaining = 100.0 - disrupted
            shortfall_mbd = consumption * disrupted / 100.0
            total_at_risk += shortfall_mbd

            days_cover = None
            res = reserves_by.get(consumer)
            if res and shortfall_mbd > 0:
                stocks = res.get("total_stocks_million_barrels") or 0
                if stocks > 0:
                    days_cover = round(stocks / shortfall_mbd)

            impact = {
                "disrupted_supply_pct": round(disrupted, 1),
                "remaining_supply_pct": round(remaining, 1),
                "at_risk_mbd": round(shortfall_mbd, 2),
                "days_of_reserve_cover": days_cover,
            }
            consumer_results[consumer] = impact
            per_consumer.setdefault(consumer, {})[sid] = impact

        ranked = sorted(
            consumer_results.items(),
            key=lambda x: x[1]["disrupted_supply_pct"],
            reverse=True,
        )
        summary = {
            "name": sc["name"],
            "global_supply_at_risk_mbd": round(total_at_risk, 1),
            "most_affected_consumers": [
                c for c, i in ranked[:5] if i["disrupted_supply_pct"] > 0
            ],
            "price_impact_pct": sc["price_impact_pct"],
            "duration_months": sc["duration_months"],
            "likelihood_tier": sc["likelihood_tier"],
        }
        if sc.get("likelihood_rationale"):
            summary["likelihood_rationale"] = sc["likelihood_rationale"]
        if sc.get("likelihood_updated_at"):
            summary["likelihood_updated_at"] = sc["likelihood_updated_at"]
        per_scenario[sid] = summary

    return per_consumer, per_scenario


# ---------------------------------------------------------------------------
# Global summary
# ---------------------------------------------------------------------------

def compute_global(hhi_results, stability, reserves):
    vals = [v["value"] for v in hhi_results.values()]
    avg_hhi = round(sum(vals) / len(vals)) if vals else 0
    critical = [c for c, v in hhi_results.items() if v["tier"] == "Critical"]
    spare = sum(p["spare_capacity_mbd"] for p in stability["producers"])
    total_res = sum(
        r["total_stocks_million_barrels"] for r in reserves["reserves"]
    ) / 1000.0
    return {
        "total_spare_capacity_mbd": round(spare, 1),
        "total_strategic_reserves_billion_barrels": round(total_res, 1),
        "average_hhi": avg_hhi,
        "consumers_in_critical_concentration": critical,
    }


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    data = load_all()
    matrix = data["trade_matrix"]

    hhi = compute_hhi(matrix)
    alignment = compute_alignment_risk(matrix, data["alignments"])
    asymmetry = compute_bilateral_asymmetry(matrix)
    consumer_scenarios, per_scenario = compute_scenario_impacts(
        matrix, data["chokepoints"], data["scenarios"], data["reserves"],
    )
    global_metrics = compute_global(hhi, data["stability"], data["reserves"])

    per_consumer = {}
    for row in matrix["matrix"]:
        c = row["consumer"]
        per_consumer[c] = {
            "consumption_mbd": row["consumption_mbd"],
            "hhi": hhi[c],
            "alignment_risk": alignment[c],
            "scenario_impacts": consumer_scenarios.get(c, {}),
        }

    output = {
        "metadata": {
            "generated_by": "compute_risk_metrics.py",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data_year": 2024,
            "alignment_risk_weights": ALIGNMENT_WEIGHTS,
            "hhi_tiers": {
                "Unconcentrated": "< 1500",
                "Moderate": "1500 - 2500",
                "Concentrated": "2500 - 5000",
                "Critical": "> 5000",
            },
            "flow_threshold_pct": FLOW_THRESHOLD_PCT,
            "notes": [
                "HHI includes domestic self-supply in concentration calculation.",
                "'Other' producer treated as Non-Aligned for alignment risk.",
                "Producer export shares derived from trade matrix (17 consumer rows); slight overestimates for producers with large flows to unmodeled 'Other'/'MENA' consumers.",
                "Scenario disruption = sum of affected supply_pct * (supply_reduction_pct / 100).",
                "Days of reserve cover = total_stocks_million_barrels / shortfall_mbd.",
            ],
        },
        "per_consumer": per_consumer,
        "per_pair": asymmetry,
        "per_scenario": per_scenario,
        "global": global_metrics,
    }

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f"Written: {OUTPUT_FILE}")
    print(f"  {len(per_consumer)} consumers analyzed")
    print(f"  {len(asymmetry)} bilateral pairs computed")
    print(f"  {len(per_scenario)} scenarios simulated")
    print(f"  Average HHI: {global_metrics['average_hhi']}")
    print(f"  Critical concentration: {', '.join(global_metrics['consumers_in_critical_concentration'])}")


if __name__ == "__main__":
    main()
