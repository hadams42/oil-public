#!/usr/bin/env python3
"""Generate a Graphviz DOT mindmap-style diagram of the global oil trade network (2024).

Consumer nodes are sized by self-production percentage and color-coded by
geopolitical alignment.  Directed edges from producers to consumers are
weighted by the share of the consumer's demand that each producer supplies
and colored by the supplier's alignment.

Usage:
    python generate_trade_dot.py
    fdp -Tpng diagrams/oil_trade.dot -o diagrams/oil_trade.png
    fdp -Tsvg diagrams/oil_trade.dot -o diagrams/oil_trade.svg
"""

from collections import defaultdict
import json
import os
import shutil
import subprocess

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "data")
OUTPUT_DIR = os.path.join(SCRIPT_DIR, "diagrams")
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "oil_trade.dot")

_GRAPHVIZ_FALLBACKS = [
    r"C:\Program Files\Graphviz\bin",
    r"C:\Program Files (x86)\Graphviz\bin",
]

def _find_fdp():
    found = shutil.which("fdp")
    if found:
        return found
    for d in _GRAPHVIZ_FALLBACKS:
        candidate = os.path.join(d, "fdp.exe")
        if os.path.isfile(candidate):
            return candidate
    return None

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
    "Russo-Kazakh": "Russo-\\nKazakh",
    "Japan": "Japan",
    "South Korea": "South\\nKorea",
    "Brazil": "Brazil",
    "Canada": "Canada",
    "Iran": "Iran",
    "Mexico": "Mexico",
    "Indonesia": "Indonesia",
    "Singapore": "Singapore",
    "United Kingdom": "United\\nKingdom",
    "Thailand": "Thailand",
    "Pakistan": "Pakistan",
    "Philippines": "Philippines",
    "MENA ex-Iran": "MENA\\nex-Iran",
    "Other": "Other\\nProducers",
}


# ---------------------------------------------------------------------------
# Color / scaling helpers
# ---------------------------------------------------------------------------

FALLBACK_COLOR = "#999999"


def _luminance(hex_color):
    """Relative luminance (0-1) from a #RRGGBB hex string (sRGB approx)."""
    r = int(hex_color[1:3], 16) / 255.0
    g = int(hex_color[3:5], 16) / 255.0
    b = int(hex_color[5:7], 16) / 255.0
    return 0.299 * r + 0.587 * g + 0.114 * b


def _font_color(hex_bg):
    """White text on dark backgrounds, near-black on light ones."""
    return "white" if _luminance(hex_bg) < 0.45 else "#1A1A1A"


def node_width(self_pct):
    return 2.5 - (self_pct / 100.0) * 1.0


def node_fontsize(self_pct):
    return max(13, int(20 - (self_pct / 100.0) * 7))


def edge_penwidth(supply_pct):
    return 0.4 + (supply_pct / 100.0) * 5.6


def edge_length(supply_pct):
    """Shorter for stronger trade links so heavy partners cluster."""
    return 5.5 - (supply_pct / 100.0) * 3.5


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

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

    self_prod = {c["country"]: c["self_produced_pct"] for c in consumers}
    consumer_names = set(self_prod)
    producers = matrix_data["producers"]
    producer_only = [p for p in producers if p not in consumer_names]

    lines = []

    # --- Graph-level attributes ---
    lines.append("digraph OilTrade {")
    lines.append("    graph [")
    lines.append("        layout=fdp")
    lines.append("        overlap=prism")
    lines.append("        overlap_scaling=3")
    lines.append("        splines=true")
    lines.append('        bgcolor="#FAFAFA"')
    lines.append("        pad=0.8")
    lines.append("        sep=\"+12\"")
    lines.append('        label="Global Oil Trade Supply Network (2024)\\n'
                 'Color \u2248 geopolitical alignment   '
                 '|   Node size \u2248 import dependence %   '
                 '|   Edge weight \u2248 share of consumer demand supplied"')
    lines.append("        labelloc=t")
    lines.append("        fontsize=24")
    lines.append('        fontname="Helvetica-Bold"')
    lines.append("    ];")
    lines.append("")
    lines.append('    node [fontname="Helvetica"];')
    lines.append('    edge [fontname="Helvetica" fontsize=10 arrowsize=0.8];')
    lines.append("")

    # --- Consumer nodes ---
    lines.append("    // ---- Consumer nodes (circle, sized by self-production %) ----")
    for c in consumers:
        name = c["country"]
        nid = NODE_ID[name]
        sp = c["self_produced_pct"]
        w = node_width(sp)
        fs = node_fontsize(sp)
        fill = align_color.get(name, FALLBACK_COLOR)
        fc = _font_color(fill)
        label = f"{DISPLAY_LABEL[name]}\\n{sp}%"

        lines.append(
            f"    {nid} ["
            f'label="{label}" '
            f"shape=circle "
            f"style=filled "
            f'fillcolor="{fill}" '
            f'fontcolor="{fc}" '
            f"fontsize={fs} "
            f"fixedsize=true "
            f"width={w:.2f} "
            f"height={w:.2f}"
            f"];"
        )
    lines.append("")

    # --- Producer-only nodes ---
    lines.append("    // ---- Producer-only nodes (hexagon) ----")
    for p in producer_only:
        nid = NODE_ID[p]
        fill = align_color.get(p, FALLBACK_COLOR)
        fc = _font_color(fill)
        label = DISPLAY_LABEL[p]
        lines.append(
            f"    {nid} ["
            f'label="{label}" '
            f"shape=hexagon "
            f"style=filled "
            f'fillcolor="{fill}" '
            f'fontcolor="{fc}" '
            f"fontsize=12 "
            f"fixedsize=true "
            f"width=1.50 "
            f"height=1.50"
            f"];"
        )
    lines.append("")

    # --- Build bidirectional trade sums for every node pair ---
    pair_trade = defaultdict(float)
    for row in matrix_data["matrix"]:
        consumer = row["consumer"]
        for producer, pct in row["supply_pct"].items():
            if pct < EDGE_MIN_PCT or producer == consumer:
                continue
            key = tuple(sorted([NODE_ID[producer], NODE_ID[consumer]]))
            pair_trade[key] += pct

    # --- Edges (len and weight driven by bidirectional trade sum) ---
    lines.append("    // ---- Supply edges (producer -> consumer) ----")
    for row in matrix_data["matrix"]:
        consumer = row["consumer"]
        cid = NODE_ID[consumer]
        for producer, pct in row["supply_pct"].items():
            if pct < EDGE_MIN_PCT or producer == consumer:
                continue

            pid = NODE_ID[producer]
            bidir = pair_trade[tuple(sorted([pid, cid]))]
            pw = edge_penwidth(pct)
            ln = max(1.0, 6.0 - (bidir / 100.0) * 5.0)
            wt = 0.5 + (bidir / 100.0) * 5.0
            color = align_color.get(producer, FALLBACK_COLOR)
            alpha = "CC" if pct < 25 else "EE"
            label_attr = f'label="{pct}%" fontcolor="{color}"' if pct >= EDGE_LABEL_MIN_PCT else ""

            lines.append(
                f"    {pid} -> {cid} ["
                f"penwidth={pw:.1f} "
                f'color="{color}{alpha}" '
                f"weight={wt:.1f} "
                f"len={ln:.1f} "
                f"{label_attr}"
                f"];"
            )
    lines.append("")

    # --- Legend ---
    lines.append("    // ---- Geopolitical alignment legend ----")
    lines.append("    subgraph cluster_legend {")
    lines.append('        graph [style=invis label=""];')
    rows = []
    rows.append('        <TR><TD COLSPAN="2" BORDER="0" CELLPADDING="6">'
                '<B><FONT POINT-SIZE="14">Geopolitical Alignment</FONT></B></TD></TR>')
    for cat_name, cat_color in legend_categories:
        fc = _font_color(cat_color)
        rows.append(
            f'        <TR>'
            f'<TD BGCOLOR="{cat_color}" WIDTH="24" HEIGHT="18" BORDER="1">'
            f'<FONT COLOR="{fc}">  </FONT></TD>'
            f'<TD ALIGN="LEFT" BORDER="0" CELLPADDING="4">'
            f'<FONT POINT-SIZE="12"> {cat_name}</FONT></TD>'
            f'</TR>'
        )
    table_body = "\n".join(rows)
    lines.append(
        f'        legend [shape=none margin=0 label=<\n'
        f'    <TABLE BORDER="0" CELLBORDER="0" CELLSPACING="2" CELLPADDING="0">\n'
        f'{table_body}\n'
        f'    </TABLE>\n'
        f'        >];'
    )
    lines.append("    }")
    lines.append("")

    lines.append("}")

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    dot_text = "\n".join(lines)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(dot_text)

    print(f"Written: {OUTPUT_FILE}")

    fdp = _find_fdp()
    if fdp is None:
        print("Warning: fdp not found; skipping PNG render. Install Graphviz or add it to PATH.")
        return

    png_file = os.path.join(OUTPUT_DIR, "oil_trade.png")
    print(f"Rendering: {png_file}")
    subprocess.run([fdp, "-Gdpi=150", "-Tpng", OUTPUT_FILE, "-o", png_file], check=True)
    print(f"Done: {png_file}")


if __name__ == "__main__":
    main()
