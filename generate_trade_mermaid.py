#!/usr/bin/env python3
"""Generate a Mermaid flowchart diagram of the global oil trade network (2024).

Consumer nodes are color-coded by geopolitical alignment and labeled with
self-production percentage.  Directed edges from producers to consumers are
weighted by the share of the consumer's demand that each producer supplies
and colored by the supplier's alignment.  Alignment subgraphs visually cluster
related countries.

Usage:
    python generate_trade_mermaid.py
    # Then render with:  mmdc -i diagrams/oil_trade.mmd -o diagrams/oil_trade_mermaid.png
    # Or paste into any Mermaid-compatible viewer (GitHub, Notion, Mermaid Live Editor, etc.)
"""

from collections import defaultdict
import json
import os
import re

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "data")
OUTPUT_DIR = os.path.join(SCRIPT_DIR, "diagrams")
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "oil_trade.mmd")

EDGE_MIN_PCT = 2.0
EDGE_LABEL_MIN_PCT = 10.0

NODE_ID = {
    "United States": "US",
    "China": "China",
    "European Economic Area": "EEA",
    "India": "India",
    "Russo-Kazakh": "RussoKazakh",
    "Japan": "Japan",
    "South Korea": "SouthKorea",
    "Brazil": "Brazil",
    "Canada": "Canada",
    "Iran": "Iran",
    "Mexico": "Mexico",
    "Indonesia": "Indonesia",
    "Singapore": "Singapore",
    "United Kingdom": "UK",
    "Thailand": "Thailand",
    "Pakistan": "Pakistan",
    "Philippines": "Philippines",
    "MENA ex-Iran": "MENA",
    "Other": "Other",
}

DISPLAY_LABEL = {
    "United States": "United States",
    "China": "China",
    "European Economic Area": "EEA",
    "India": "India",
    "Russo-Kazakh": "Russo-Kazakh",
    "Japan": "Japan",
    "South Korea": "South Korea",
    "Brazil": "Brazil",
    "Canada": "Canada",
    "Iran": "Iran",
    "Mexico": "Mexico",
    "Indonesia": "Indonesia",
    "Singapore": "Singapore",
    "United Kingdom": "United Kingdom",
    "Thailand": "Thailand",
    "Pakistan": "Pakistan",
    "Philippines": "Philippines",
    "MENA ex-Iran": "MENA ex-Iran",
    "Other": "Other Producers",
}

FALLBACK_COLOR = "#999999"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _luminance(hex_color):
    """Relative luminance (0-1) from a #RRGGBB hex string (sRGB approx)."""
    r = int(hex_color[1:3], 16) / 255.0
    g = int(hex_color[3:5], 16) / 255.0
    b = int(hex_color[5:7], 16) / 255.0
    return 0.299 * r + 0.587 * g + 0.114 * b


def _font_color(hex_bg):
    """White text on dark backgrounds, near-black on light ones."""
    return "#fff" if _luminance(hex_bg) < 0.45 else "#1A1A1A"


def _edge_penwidth(supply_pct):
    """Mermaid stroke-width in integer px, same formula as DOT version."""
    return max(1, round(0.4 + (supply_pct / 100.0) * 5.6))


def _subgraph_id(alignment_name):
    """Convert an alignment name to a valid Mermaid identifier."""
    return re.sub(r"[^A-Za-z0-9]", "", alignment_name)


def _build_alignment_lookups(alignments):
    """Return (color_map, name_map, ordered_categories) from alignments data."""
    color_map = {a["entity"]: a["color"] for a in alignments}
    color_map["Other"] = FALLBACK_COLOR
    name_map = {a["entity"]: a["alignment"] for a in alignments}
    name_map["Other"] = "Mixed / Other"
    seen = set()
    categories = []
    for a in alignments:
        if a["alignment"] not in seen:
            seen.add(a["alignment"])
            categories.append((a["alignment"], a["color"]))
    categories.append(("Mixed / Other", FALLBACK_COLOR))
    return color_map, name_map, categories


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    with open(os.path.join(DATA_DIR, "consumers.json")) as f:
        consumers = json.load(f)
    with open(os.path.join(DATA_DIR, "trade_matrix.json")) as f:
        matrix_data = json.load(f)
    with open(os.path.join(DATA_DIR, "alignments.json")) as f:
        alignment_data = json.load(f)

    align_color, align_name, legend_categories = _build_alignment_lookups(
        alignment_data["entities"]
    )

    align_groups = defaultdict(list)
    for entity, alignment in align_name.items():
        if entity in NODE_ID:
            align_groups[alignment].append(entity)

    self_prod = {c["country"]: c["self_produced_pct"] for c in consumers}
    consumer_names = set(self_prod)
    producers = matrix_data["producers"]
    producer_only = set(p for p in producers if p not in consumer_names)

    lines = []

    # --- YAML front-matter title ---
    lines.append("---")
    lines.append("title: Global Oil Trade Supply Network (2024)")
    lines.append("---")
    lines.append("flowchart LR")
    lines.append("")

    # --- Color key as Mermaid comments ---
    lines.append("%% Color key (geopolitical alignment):")
    for cat_name, cat_color in legend_categories:
        lines.append(f"%%   {cat_color} = {cat_name}")
    lines.append("")

    # --- classDef per alignment ---
    for cat_name, cat_color in legend_categories:
        cls = _subgraph_id(cat_name)
        fc = _font_color(cat_color)
        lines.append(
            f"    classDef {cls} fill:{cat_color},stroke:{cat_color},color:{fc}"
        )
    lines.append("")

    # --- Alignment subgraphs containing nodes ---
    for cat_name, _cat_color in legend_categories:
        sg_id = _subgraph_id(cat_name)
        members = align_groups.get(cat_name, [])
        if not members:
            continue

        lines.append(f"    subgraph {sg_id} [{cat_name}]")

        for entity in members:
            nid = NODE_ID[entity]
            label = DISPLAY_LABEL[entity]

            if entity in producer_only:
                lines.append(
                    f'        {nid}{{{{"{label}"}}}}:::{sg_id}'
                )
            elif entity in consumer_names:
                sp = self_prod[entity]
                lines.append(
                    f'        {nid}(("{label}<br/>{sp}%")):::{sg_id}'
                )
            else:
                lines.append(f'        {nid}["{label}"]:::{sg_id}')

        lines.append("    end")
        lines.append("")

    # --- Supply edges (producer -> consumer) ---
    edge_index = 0
    edge_styles = []

    for row in matrix_data["matrix"]:
        consumer = row["consumer"]
        cid = NODE_ID[consumer]
        for producer, pct in row["supply_pct"].items():
            if pct < EDGE_MIN_PCT or producer == consumer:
                continue

            pid = NODE_ID[producer]
            color = align_color.get(producer, FALLBACK_COLOR)
            pw = _edge_penwidth(pct)

            if pct >= EDGE_LABEL_MIN_PCT:
                lines.append(f"    {pid} -->|{pct}%| {cid}")
            else:
                lines.append(f"    {pid} --> {cid}")

            edge_styles.append((edge_index, color, pw))
            edge_index += 1

    lines.append("")

    # --- linkStyle per edge (color + stroke-width) ---
    for idx, color, pw in edge_styles:
        lines.append(f"    linkStyle {idx} stroke:{color},stroke-width:{pw}px")
    lines.append("")

    # --- Write output ---
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    mmd_text = "\n".join(lines)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(mmd_text)

    print(f"Written: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
