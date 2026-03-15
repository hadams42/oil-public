import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(
  __dirname,
  "../dashboard/src/data/countries-simplified.geojson",
);

const GEO_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const M49_TO_ISO3: Record<string, string> = {
  "004": "AFG", "008": "ALB", "012": "DZA", "020": "AND", "024": "AGO",
  "028": "ATG", "032": "ARG", "051": "ARM", "036": "AUS", "040": "AUT",
  "031": "AZE", "044": "BHS", "048": "BHR", "050": "BGD", "052": "BRB",
  "112": "BLR", "056": "BEL", "084": "BLZ", "204": "BEN", "064": "BTN",
  "068": "BOL", "070": "BIH", "072": "BWA", "076": "BRA", "096": "BRN",
  "100": "BGR", "854": "BFA", "108": "BDI", "132": "CPV", "116": "KHM",
  "120": "CMR", "124": "CAN", "140": "CAF", "148": "TCD", "152": "CHL",
  "156": "CHN", "170": "COL", "174": "COM", "178": "COG", "180": "COD",
  "188": "CRI", "384": "CIV", "191": "HRV", "192": "CUB", "196": "CYP",
  "203": "CZE", "208": "DNK", "262": "DJI", "212": "DMA", "214": "DOM",
  "218": "ECU", "818": "EGY", "222": "SLV", "226": "GNQ", "232": "ERI",
  "233": "EST", "748": "SWZ", "231": "ETH", "242": "FJI", "246": "FIN",
  "250": "FRA", "266": "GAB", "270": "GMB", "268": "GEO", "276": "DEU",
  "288": "GHA", "300": "GRC", "308": "GRD", "320": "GTM", "324": "GIN",
  "624": "GNB", "328": "GUY", "332": "HTI", "340": "HND", "348": "HUN",
  "352": "ISL", "356": "IND", "360": "IDN", "364": "IRN", "368": "IRQ",
  "372": "IRL", "376": "ISR", "380": "ITA", "388": "JAM", "392": "JPN",
  "400": "JOR", "398": "KAZ", "404": "KEN", "296": "KIR", "408": "PRK",
  "410": "KOR", "414": "KWT", "417": "KGZ", "418": "LAO", "428": "LVA",
  "422": "LBN", "426": "LSO", "430": "LBR", "434": "LBY", "438": "LIE",
  "440": "LTU", "442": "LUX", "450": "MDG", "454": "MWI", "458": "MYS",
  "462": "MDV", "466": "MLI", "470": "MLT", "478": "MRT", "480": "MUS",
  "484": "MEX", "498": "MDA", "496": "MNG", "499": "MNE", "504": "MAR",
  "508": "MOZ", "104": "MMR", "516": "NAM", "524": "NPL", "528": "NLD",
  "554": "NZL", "558": "NIC", "562": "NER", "566": "NGA", "807": "MKD",
  "578": "NOR", "512": "OMN", "586": "PAK", "591": "PAN", "598": "PNG",
  "600": "PRY", "604": "PER", "608": "PHL", "616": "POL", "620": "PRT",
  "634": "QAT", "642": "ROU", "643": "RUS", "646": "RWA", "882": "WSM",
  "678": "STP", "682": "SAU", "686": "SEN", "688": "SRB", "694": "SLE",
  "702": "SGP", "703": "SVK", "705": "SVN", "090": "SLB", "706": "SOM",
  "710": "ZAF", "728": "SSD", "724": "ESP", "144": "LKA", "729": "SDN",
  "740": "SUR", "752": "SWE", "756": "CHE", "760": "SYR", "158": "TWN",
  "762": "TJK", "834": "TZA", "764": "THA", "626": "TLS", "768": "TGO",
  "780": "TTO", "788": "TUN", "792": "TUR", "795": "TKM", "800": "UGA",
  "804": "UKR", "784": "ARE", "826": "GBR", "840": "USA", "858": "URY",
  "860": "UZB", "548": "VUT", "862": "VEN", "704": "VNM", "887": "YEM",
  "894": "ZMB", "716": "ZWE", "732": "ESH", "275": "PSE", "010": "ATA",
  "304": "GRL", "540": "NCL", "090": "SLB", "574": "NFK",
};

interface TopoArc {
  type: string;
  arcs: number[][][] | number[][];
  id?: string;
  properties?: Record<string, unknown>;
}

function decodeArcs(topology: Record<string, unknown>): number[][][] {
  const arcsRaw = topology.arcs as number[][][];
  const transform = topology.transform as {
    scale: [number, number];
    translate: [number, number];
  } | undefined;

  if (!transform) return arcsRaw;

  const { scale, translate } = transform;
  return arcsRaw.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });
}

function arcToCoords(arcIndex: number, decodedArcs: number[][][]): number[][] {
  if (arcIndex >= 0) return decodedArcs[arcIndex];
  return [...decodedArcs[~arcIndex]].reverse();
}

function ringToCoords(ring: number[], decodedArcs: number[][][]): number[][] {
  const coords: number[][] = [];
  for (const idx of ring) {
    const arcCoords = arcToCoords(idx, decodedArcs);
    for (let i = coords.length > 0 ? 1 : 0; i < arcCoords.length; i++) {
      coords.push(arcCoords[i]);
    }
  }
  return coords;
}

async function main() {
  console.log("Fetching world-atlas 110m TopoJSON...");
  const res = await fetch(GEO_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const topo = (await res.json()) as Record<string, unknown>;

  const objects = topo.objects as Record<
    string,
    { type: string; geometries: TopoArc[] }
  >;
  const countriesObj = objects.countries;
  if (!countriesObj) throw new Error("No 'countries' object in topology");

  console.log("Decoding arcs...");
  const decodedArcs = decodeArcs(topo);

  console.log("Converting geometries...");
  let unmapped = 0;
  const features = countriesObj.geometries.map((geom) => {
    let geometry: Record<string, unknown>;

    if (geom.type === "Polygon") {
      const rings = geom.arcs as number[][];
      geometry = {
        type: "Polygon",
        coordinates: rings.map((ring) => ringToCoords(ring, decodedArcs)),
      };
    } else if (geom.type === "MultiPolygon") {
      const polys = geom.arcs as number[][][];
      geometry = {
        type: "MultiPolygon",
        coordinates: polys.map((poly) =>
          poly.map((ring) => ringToCoords(ring, decodedArcs)),
        ),
      };
    } else {
      geometry = { type: geom.type };
    }

    const m49 = geom.id ?? "";
    const iso3 = M49_TO_ISO3[m49] ?? null;
    if (!iso3 && m49) unmapped++;

    return {
      type: "Feature" as const,
      properties: {
        ISO_A3: iso3,
        M49: m49,
      },
      geometry,
    };
  });

  const geojson = {
    type: "FeatureCollection" as const,
    features,
  };

  const json = JSON.stringify(geojson);
  writeFileSync(OUTPUT_PATH, json + "\n");

  const sizeKB = (Buffer.byteLength(json) / 1024).toFixed(0);
  console.log(`Wrote ${OUTPUT_PATH}`);
  console.log(`  ${features.length} features, ${sizeKB} KB`);
  if (unmapped) console.log(`  ${unmapped} features without ISO_A3 mapping`);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
