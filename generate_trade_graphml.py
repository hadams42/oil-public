#!/usr/bin/env python3
"""Generate a GraphML file of the global oil trade network (2024).

Nodes carry alignment, color, and self-production data attributes plus
yEd-compatible visual extensions (y:ShapeNode, y:PolyLineEdge) so the
file renders with full styling in yEd Graph Editor.  Plain data attributes
also enable import into Gephi, Cytoscape, NetworkX, etc.

Usage:
    python generate_trade_graphml.py
    # Then open diagrams/oil_trade.graphml in yEd, Gephi, Cytoscape, etc.
    # In yEd: Layout > Organic or Layout > Hierarchical for best results.
"""

from collections import defaultdict
import json
import os
from xml.sax.saxutils import escape

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "data")
OUTPUT_DIR = os.path.join(SCRIPT_DIR, "diagrams")
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "oil_trade.graphml")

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
    return "#FFFFFF" if _luminance(hex_bg) < 0.45 else "#1A1A1A"


def _node_size(self_pct):
    """Node diameter in yEd px: larger for more import-dependent countries."""
    return 120.0 - (self_pct / 100.0) * 60.0


def _node_fontsize(self_pct):
    return max(10, int(16 - (self_pct / 100.0) * 6))


def _edge_penwidth(supply_pct):
    """Same formula as DOT version, kept as float for yEd LineStyle."""
    return 0.4 + (supply_pct / 100.0) * 5.6


def _build_alignment_lookups(alignments):
    """Return (color_map, name_map) from alignments data."""
    color_map = {a["entity"]: a["color"] for a in alignments}
    color_map["Other"] = FALLBACK_COLOR
    name_map = {a["entity"]: a["alignment"] for a in alignments}
    name_map["Other"] = "Mixed / Other"
    return color_map, name_map


# ---------------------------------------------------------------------------
# XML fragments
# ---------------------------------------------------------------------------

_GRAPHML_HEADER = """\
<?xml version="1.0" encoding="UTF-8"?>
<graphml xmlns="http://graphml.graphstruct.org/xmlns"
         xmlns:y="http://www.yworks.com/xml/graphml"
         xmlns:yed="http://www.yworks.com/xml/yed/3"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://graphml.graphstruct.org/xmlns
                             http://graphml.graphstruct.org/xmlns/1.0/graphml.xsd">
  <!-- data attributes (usable by Gephi / NetworkX / Cytoscape) -->
  <key id="d_label"      for="node" attr.name="label"             attr.type="string"/>
  <key id="d_alignment"  for="node" attr.name="alignment"         attr.type="string"/>
  <key id="d_color"      for="node" attr.name="color"             attr.type="string"/>
  <key id="d_self_pct"   for="node" attr.name="self_produced_pct" attr.type="double"/>
  <key id="d_node_type"  for="node" attr.name="node_type"         attr.type="string"/>
  <key id="d_supply_pct" for="edge" attr.name="supply_pct"        attr.type="double"/>
  <key id="d_edge_color" for="edge" attr.name="color"             attr.type="string"/>
  <!-- yEd visual keys -->
  <key for="node" id="d_ng" yfiles.type="nodegraphics"/>
  <key for="edge" id="d_eg" yfiles.type="edgegraphics"/>
  <graph id="OilTrade" edgedefault="directed">"""

_GRAPHML_FOOTER = """\
  </graph>
</graphml>"""


def _node_xml(nid, label_text, fill, fc, shape, size, fontsize,
              alignment, self_pct=None, node_type="consumer"):
    """Return XML lines for a single <node> element."""
    lines = [f'    <node id="{nid}">']
    lines.append(f'      <data key="d_label">{escape(label_text.replace(chr(10), " "))}</data>')
    lines.append(f'      <data key="d_alignment">{escape(alignment)}</data>')
    lines.append(f'      <data key="d_color">{fill}</data>')
    if self_pct is not None:
        lines.append(f'      <data key="d_self_pct">{self_pct}</data>')
    lines.append(f'      <data key="d_node_type">{node_type}</data>')
    lines.append( '      <data key="d_ng">')
    lines.append( '        <y:ShapeNode>')
    lines.append(f'          <y:Geometry height="{size:.1f}" width="{size:.1f}" x="0.0" y="0.0"/>')
    lines.append(f'          <y:Fill color="{fill}" transparent="false"/>')
    lines.append(f'          <y:BorderStyle color="{fill}" type="line" width="1.0"/>')
    lines.append(f'          <y:NodeLabel alignment="center" autoSizePolicy="content"'
                 f' fontFamily="Dialog" fontSize="{fontsize}" fontStyle="plain"'
                 f' hasBackgroundColor="false" hasLineColor="false"'
                 f' textColor="{fc}">{escape(label_text)}</y:NodeLabel>')
    lines.append(f'          <y:Shape type="{shape}"/>')
    lines.append( '        </y:ShapeNode>')
    lines.append( '      </data>')
    lines.append( '    </node>')
    return lines


def _edge_xml(eid, source, target, pct, color, pw, show_label):
    """Return XML lines for a single <edge> element."""
    lines = [f'    <edge id="e{eid}" source="{source}" target="{target}">']
    lines.append(f'      <data key="d_supply_pct">{pct}</data>')
    lines.append(f'      <data key="d_edge_color">{color}</data>')
    lines.append( '      <data key="d_eg">')
    lines.append( '        <y:PolyLineEdge>')
    lines.append(f'          <y:LineStyle color="{color}" type="line" width="{pw:.1f}"/>')
    lines.append( '          <y:Arrows source="none" target="standard"/>')
    if show_label:
        lines.append(f'          <y:EdgeLabel visible="true"'
                     f' textColor="{color}">{pct}%</y:EdgeLabel>')
    lines.append( '        </y:PolyLineEdge>')
    lines.append( '      </data>')
    lines.append( '    </edge>')
    return lines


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

    align_color, align_name = _build_alignment_lookups(
        alignment_data["entities"]
    )

    self_prod = {c["country"]: c["self_produced_pct"] for c in consumers}
    consumer_names = set(self_prod)
    producers = matrix_data["producers"]
    producer_only = [p for p in producers if p not in consumer_names]

    lines = [_GRAPHML_HEADER]

    # --- Consumer nodes (ellipse, sized by import dependence) ---
    for c in consumers:
        name = c["country"]
        nid = NODE_ID[name]
        sp = c["self_produced_pct"]
        sz = _node_size(sp)
        fs = _node_fontsize(sp)
        fill = align_color.get(name, FALLBACK_COLOR)
        fc = _font_color(fill)
        alignment = align_name.get(name, "Mixed / Other")
        label_text = f"{DISPLAY_LABEL[name]}\n{sp}%"

        lines.extend(_node_xml(
            nid, label_text, fill, fc,
            shape="ellipse", size=sz, fontsize=fs,
            alignment=alignment, self_pct=sp, node_type="consumer",
        ))

    # --- Producer-only nodes (hexagon, fixed size) ---
    for p in producer_only:
        nid = NODE_ID[p]
        fill = align_color.get(p, FALLBACK_COLOR)
        fc = _font_color(fill)
        alignment = align_name.get(p, "Mixed / Other")

        lines.extend(_node_xml(
            nid, DISPLAY_LABEL[p], fill, fc,
            shape="hexagon", size=75.0, fontsize=12,
            alignment=alignment, node_type="producer",
        ))

    # --- Supply edges (producer -> consumer) ---
    edge_idx = 0
    for row in matrix_data["matrix"]:
        consumer = row["consumer"]
        cid = NODE_ID[consumer]
        for producer, pct in row["supply_pct"].items():
            if pct < EDGE_MIN_PCT or producer == consumer:
                continue
            pid = NODE_ID[producer]
            color = align_color.get(producer, FALLBACK_COLOR)
            pw = _edge_penwidth(pct)

            lines.extend(_edge_xml(
                edge_idx, pid, cid, pct, color, pw,
                show_label=(pct >= EDGE_LABEL_MIN_PCT),
            ))
            edge_idx += 1

    lines.append(_GRAPHML_FOOTER)

    # --- Write output ---
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    graphml_text = "\n".join(lines)
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(graphml_text)

    print(f"Written: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
