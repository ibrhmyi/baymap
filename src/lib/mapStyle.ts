import type {
  Map as CityMap,
  ExpressionSpecification,
  GeoJSONSource,
  FilterSpecification,
} from "maplibre-gl";
import { base as basePath, type Catalog, type Site } from "./catalog";
import { rank, type Lens } from "./priority";
import {
  facadeBands,
  glassBodyHex,
  facadeToneHex,
  roofToneHex,
  monumentHeight,
  ROOF_CAP_M,
  siteBrandPalette,
  type BrandPalette,
} from "./colors";
import type { MultiPolygon, Polygon } from "geojson";
import { OFFICE_TOWERS, SCULPTED_MONUMENT_BUILDING_IDS } from "./sculpted";
import type { facades } from "./facades";

/**
 * Non-company buildings stay quiet dark obsidian so streets and company
 * buildings read clearly through the city mass, then step further back while
 * a company or building is selected. Premultiplied over #1b1b1d at opacity 1
 * so MapLibre renders context buildings in a single depth-tested pass instead
 * of a two-pass translucent extrusion.
 */
type MapState = {
  selectedKey: string;
  shellKey: string;
  siteBits: Map<string, number>;
  shellFeatures: Map<string, GeoJSON.Feature[]>;
  streetVis: "visible" | "none";
  roofVis: "visible" | "none";
  orgOpacity: number;
  shellOpacity: number;
  orderMode: "normal" | "cutaway";
};
const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const mapStates = new WeakMap<CityMap, MapState>();

// Each extruded piece carries its own base and top: a whole building, or one
// OSM part (podium, setback, tower) of a building with real massing.
const height: ExpressionSpecification = ["get", "topM"];
const base: ExpressionSpecification = ["get", "baseM"];
/** Extrusions skip the plan outline of a massed building... */
const solid: FilterSpecification = ["!=", ["get", "role"], "plan"];
/** ...and outlines, glows and hit targets skip its individual parts. */
const flat: FilterSpecification = ["!=", ["get", "role"], "mass"];
/** The pale ledge between two companies' bands on a shared building. */
const LEDGE_M = 0.6;
const LEDGE_HEX = "#AEB7C4";
/** A shared building's lower colour bands have no roof of their own. */
const capped: FilterSpecification = ["!=", ["get", "cap"], false];
/** Share of each tall landmark model's height that blocks the view. */
const OCCLUDER_SHARE: Record<string, number> = {
  "b-415-mission-st": 1,
  "b-181-fremont-st": 1,
  "b-535-mission-st": 1,
  "b-555-california-st": 1,
  "b-600-montgomery-st": 0.55,
  "b-1-warriors-way": 1,
};
const hovered: ExpressionSpecification = [
  "boolean",
  ["feature-state", "hover"],
  false,
];
const dim: ExpressionSpecification = [
  "boolean",
  ["feature-state", "dim"],
  false,
];
const hiring: ExpressionSpecification = [
  "boolean",
  ["feature-state", "hiring"],
  false,
];
const selectedState: ExpressionSpecification = [
  "boolean",
  ["feature-state", "selected"],
  false,
];
const isSculpted: FilterSpecification = [
  "in",
  ["get", "id"],
  ["literal", [...SCULPTED_MONUMENT_BUILDING_IDS]],
];
const all = (...f: FilterSpecification[]) =>
  ["all", ...f] as FilterSpecification;
const isOrgSite: FilterSpecification = [
  "all",
  ["!=", ["get", "kind"], "landmark"],
  ["!", isSculpted],
];
// A building on the map whose companies have all moved out.
const isVacant: FilterSpecification = [
  "all",
  ["==", ["get", "kind"], "landmark"],
  ["!", isSculpted],
];
// Plain grey a few shades off the ground, the same at every zoom: the city
// gives the street grid its shape and then steps back, so the companies'
// buildings are what the eye finds. Tones are premultiplied over #1b1b1d so
// opacity stays 1.0 (single-pass fill-extrusion) and stay constant on selection
// so clicking a building never forces MapLibre to re-tile 40k context buildings.
const plainGrey = (h: string): ExpressionSpecification => [
  "interpolate",
  ["linear"],
  ["get", h],
  0,
  "#202022",
  40,
  "#242426",
  150,
  "#2b2b2d",
];
/** Measured blocks not to draw, by height and place: the Dewey Monument's
 *  stand-in (unionSquare.ts), Sinbad's, pulled down for the ferry gates, the
 *  straight shaft that stands for Grace Cathedral's spire, Pier 39's carousel,
 *  One Bush's pavilion, and landmarks of cityIcons.ts, these only from the zoom that shows their models. */
export const HIDDEN = [[18.2, -122.40751, 37.78794], [4.5, -122.39186, 37.79468], [75, -122.41367, 37.79183], [9.6, -122.41066, 37.81071],
  ...[18.9, 60, 77.7].map((h) => [h, -122.42539, 37.78423, 15]),
  [15, -122.4602, 37.7726, 15], [8.3, -122.46032, 37.77237, 15],
  [29.1, -122.42067, 37.77861, 15], [28.2, -122.42065, 37.77942, 15],
  [14.1, -122.42693, 37.76436, 15], [8.2, -122.42682, 37.76418, 15],
  [26.1, -122.42065, 37.77764, 15],
  ...[18.3, 20, 28].map((h) => [h, -122.42986, 37.78507, 15]),
  [11, -122.50047, 37.78454, 15], [11, -122.50072, 37.78476, 15], [17, -122.50101, 37.78458, 15], [17, -122.50092, 37.78442, 15], [17, -122.50071, 37.78431, 15], [21, -122.50110, 37.78430, 15], [15, -122.50072, 37.78456, 15],
  [17, -122.43474, 37.76202, 15],
  [6.1, -122.40031, 37.7906],
  [10.4, -122.4239, 37.80641, 15], [10.6, -122.42257, 37.80673, 15], [11.5, -122.42527, 37.80662, 15],
  [13.2, -122.5094, 37.7704, 15], [10.1, -122.5087, 37.765, 15],
  [10.7, -122.4704, 37.7701, 15], [8.4, -122.4696, 37.7702, 15],
  [23, -122.4173, 37.7781, 15],
  [14.2, -122.4124, 37.7813, 15],
  [12.4, -122.4686, 37.7699, 15],
  [18, -122.4114, 37.7921, 15],
  [21.6, -122.4525, 37.7756, 15], [57.9, -122.4523, 37.7752, 15], [57.9, -122.4526, 37.7752, 15],
  [18.3, -122.4597, 37.7874, 15], [16.5, -122.4601, 37.7871, 15],
  [11.2, -122.4571, 37.7806, 15],
  ...[4.3, 6, 12].map((h) => [h, -122.5101, 37.7694, 15]),
  [12.5, -122.4597, 37.7999, 15], [12.4, -122.4593, 37.8004, 15], [13, -122.459, 37.8009, 15], [12.4, -122.4586, 37.8013, 15], [13, -122.4583, 37.8018, 15],
  [8.3, -122.4063, 37.795, 15], [16.3, -122.4061, 37.7926, 15],
  [14, -122.425, 37.7933, 15],
  [37, -122.4019, 37.7883, 15], [37, -122.4019, 37.7878, 15],
  [22, -122.411, 37.78, 15], [9.9, -122.4227, 37.8057, 15], [30.4, -122.4136, 37.7919, 15], [20.2, -122.4104, 37.7916, 15],
];

export function addLayers(map: CityMap, data: Catalog) {
  const shellFeatures = new Map<string, GeoJSON.Feature[]>();
  mapStates.set(map, {
    selectedKey: "",
    shellKey: "",
    siteBits: new Map(),
    shellFeatures,
    streetVis: "visible",
    roofVis: "visible",
    orgOpacity: 1,
    shellOpacity: 1,
    orderMode: "normal",
  });
  // Keep all 2D draped layers in one contiguous stack before symbol and 3D
  // layers so MapLibre's terrain RTT pool caches the entire draped basemap
  // instead of evicting and re-rasterizing hillshade + roads every frame.
  const beforeSymbols = map.getLayer("street-names-major")
    ? "street-names-major"
    : undefined;

  // Neutral studio architectural key light so brand glass hues stay pure
  map.setLight({
    anchor: "map",
    position: [1.2, 225, 48],
    intensity: 0.56,
    color: "#F8FAFC",
  });

  map.addSource("districts", {
    type: "geojson",
    data: data.districts,
    promoteId: "id",
  });

  map.addLayer(
    {
      id: "districts-fill",
      source: "districts",
      type: "fill",
      minzoom: 11.5,
      maxzoom: 14.5,
      paint: {
        "fill-color": "#FFFFFF",
        "fill-opacity": ["case", hovered, 0.025, 0],
      },
    },
    beforeSymbols,
  );

  map.addLayer(
    {
      id: "districts-line",
      source: "districts",
      type: "line",
      minzoom: 11.5,
      maxzoom: 14.5,
      paint: {
        "line-color": "#FFFFFF",
        "line-opacity": 0.045,
        "line-width": 0.75,
      },
    },
    beforeSymbols,
  );

  // The rest of the city, building by building at its measured height:
  // DataSF footprints with the 2010 LiDAR roof heights, towers and newer
  // buildings from OpenStreetMap (scripts/pipeline/city.ts). Each building
  // is its own feature, so on a hill it stands on its own patch of ground.
  // Cap at z14 (matching source:"buildings"): every building is already an
  // individual footprint at z14 (~0.47 m grid) without z15's 2.2x unsimplified
  // LiDAR point explosion or 3x tile streaming churn on zoom-in.
  map.addSource("city", {
    type: "vector",
    tiles: [
      (typeof location === "undefined" ? "" : location.origin) +
        basePath +
        "/city/{z}/{x}/{y}.pbf",
    ],
    minzoom: 11,
    maxzoom: 14,
    bounds: [-122.56, 37.68, -122.33, 37.84],
    attribution: "Buildings: DataSF LiDAR, OpenStreetMap",
  });
  // Group HIDDEN exclusions by integer decimetres so MapLibre's match expression
  // uses valid integer labels and ~99% of city buildings pass in one O(1) lookup.
  const hiddenByDeci = new Map<number, [number, number, number, number][]>();
  for (const [h, lng, lat, zoom = 0] of HIDDEN) {
    const key = Math.round(h * 10);
    let list = hiddenByDeci.get(key);
    if (!list) hiddenByDeci.set(key, (list = []));
    list.push([h, lng, lat, zoom]);
  }
  const hiddenCases: unknown[] = [];
  for (const [key, entries] of hiddenByDeci) {
    const clauses = entries.map(([h, lng, lat, zoom]) => [
      "any",
      ["<", ["zoom"], zoom],
      ["!=", ["get", "h"], h],
      [">", ["distance", { type: "Point", coordinates: [lng, lat] }], 4],
    ]);
    hiddenCases.push(key, clauses.length === 1 ? clauses[0] : ["all", ...clauses]);
  }
  map.addLayer({
    id: "context-buildings",
    source: "city",
    "source-layer": "city",
    type: "fill-extrusion",
    filter: [
      "match",
      ["round", ["*", ["number", ["get", "h"], -1], 10]],
      ...hiddenCases,
      true,
    ] as never,
    paint: {
      "fill-extrusion-height": ["get", "h"],
      "fill-extrusion-base": ["coalesce", ["get", "b"], 0],
      "fill-extrusion-color": plainGrey("h"),
      "fill-extrusion-vertical-gradient": true,
      "fill-extrusion-opacity": 1,
    },
  });

  // geojson-vt drops tolerance to 0 at z === maxzoom (14). Prune collinear /
  // sub-0.35 m LiDAR micro-jogs on the opaque extrusion bodies (facades.ts and
  // fronts.ts still use raw Site.footprint) to cut close-up org-buildings ~35%.
  const EPS_SQ = 3.5e-6 * 3.5e-6;
  const trimRing = (ring: number[][]): number[][] => {
    const n = ring.length;
    if (n <= 7) return ring;
    const out: number[][] = [ring[0]];
    for (let i = 1; i < n - 1; i++) {
      const a = out[out.length - 1], p = ring[i], b = ring[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], lenSq = dx * dx + dy * dy;
      let dSq: number;
      if (lenSq === 0) dSq = (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2;
      else {
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
        dSq = (p[0] - (a[0] + t * dx)) ** 2 + (p[1] - (a[1] + t * dy)) ** 2;
      }
      if (dSq > EPS_SQ) out.push(p);
    }
    out.push(ring[n - 1]);
    return out.length >= 4 ? out : ring;
  };
  const trimGeom = (g: Polygon | MultiPolygon): Polygon | MultiPolygon =>
    g.type === "Polygon"
      ? { type: "Polygon", coordinates: g.coordinates.map(trimRing) }
      : { type: "MultiPolygon", coordinates: g.coordinates.map((p) => p.map(trimRing)) };

  map.addSource("buildings", {
    type: "geojson",
    promoteId: "id",
    // Big tiles. MapLibre picks tiles by the ground in view, not by how
    // tall what stands on them is: up close, a tower whose base was just
    // below the screen lost its body and showed as a hollow glass facade.
    // A z14 tile (~1.2 km) reaches past the screen edge; tolerance 0.45 (~21 cm)
    // keeps silhouettes exact while pruning sub-pixel LiDAR micro-jogs.
    maxzoom: 14,
    tolerance: 0.45,
    data: {
      type: "FeatureCollection",
      features: data.sites.flatMap((b) => {
        const pal = siteBrandPalette(b);
        const h = b.displayHeightM ?? monumentHeight(b);
        const isPureLandmark = !b.tenants.length;
        const colors = (p: BrandPalette) => ({
          brandHex: p.hex,
          bodyHex: glassBodyHex(p),
          toneHex: facadeToneHex(p),
          roofHex: roofToneHex(p),
          selectedHex: p.selectedHex,
          crownHex:
            "#" +
            p.crownRgb
              .map((v) =>
                Math.max(0, Math.min(255, Math.round(v)))
                  .toString(16)
                  .padStart(2, "0"),
              )
              .join(""),
          titanium: p.titanium,
        });
        const properties = {
          id: b.id,
          heightM: b.heightM,
          displayHeightM: h,
          kind: isPureLandmark
            ? "landmark"
            : b.tenants.some((t) => t.org.kind === "company")
              ? "company"
              : "institution",
          ...colors(pal),
          tenantCount: b.tenants.length,
        };
        // A shared building's body is stacked bands, one per company, most
        // important on top; the plan outline, glow and hit target stay whole.
        const bands = facadeBands(b);
        const stack = (geometry: Polygon | MultiPolygon, baseM: number, topM: number) =>
          bands.length < 2
            ? [{ type: "Feature" as const, geometry, properties: { ...properties, role: "mass", baseM, topM } }]
            : bands.flatMap(({ lo, hi, pal: p }) => {
                const from = Math.max(baseM, lo);
                const to = Math.min(topM, hi);
                if (to - from < 0.05) return [];
                // Where one company's band meets the next, a pale ledge
                // marks the split, so two brands of the same hue still
                // read as two companies.
                const ledge = to < topM ? Math.min(LEDGE_M, (to - from) / 3) : 0;
                const band = {
                  type: "Feature" as const,
                  geometry,
                  properties: {
                    ...properties,
                    ...colors(p),
                    role: "mass",
                    baseM: from,
                    topM: to - ledge,
                    // Only a band at the top of its part wears the roof cap.
                    cap: to === topM,
                  },
                };
                if (!ledge) return [band];
                return [
                  band,
                  {
                    ...band,
                    properties: {
                      ...band.properties,
                      bodyHex: LEDGE_HEX,
                      brandHex: LEDGE_HEX,
                      toneHex: LEDGE_HEX,
                      roofHex: LEDGE_HEX,
                      selectedHex: LEDGE_HEX,
                      baseM: to - ledge,
                      topM: to,
                      cap: false,
                    },
                  },
                ];
              });
        const banded = bands.length > 1;
        const bodyFoot = trimGeom(b.footprint);
        const whole = {
          type: "Feature" as const,
          geometry: bodyFoot,
          properties: {
            ...properties,
            role: b.massing || banded ? "plan" : "whole",
            baseM: 0,
            topM: Math.max(h, 6),
          },
        };
        const parts = b.massing
          ? b.massing.flatMap((part) =>
              stack(
                { type: "Polygon", coordinates: part.polygon.map(trimRing) },
                part.base,
                Math.max(part.top, part.base + 3, 6),
              ),
            )
          : banded
            ? stack(bodyFoot, 0, Math.max(h, 6))
            : [];
        const list: GeoJSON.Feature[] = [whole, ...parts];
        if (!SCULPTED_MONUMENT_BUILDING_IDS.has(b.id)) {
          shellFeatures.set(
            b.id,
            parts.length ? parts : [whole],
          );
        }
        return list;
      }),
    },
  });

  // Footprint hover/selection glow is drawn in facades.ts so building hover
  // never invalidates MapLibre's cached terrain RTT stack or rasterizes
  // hundreds of thousands of zero-opacity line vertices.

  const officeColor = (finish: ExpressionSpecification | string): ExpressionSpecification => [
    "case",
    selectedState, "#1b1b1d",
    ["boolean", ["feature-state", "muted"], false], "#46484d",
    dim, "#18181a",
    hovered, ["get", "selectedHex"],
    finish,
  ];
  map.addLayer({
    id: "org-buildings",
    type: "fill-extrusion",
    source: "buildings",
    filter: all(isOrgSite, solid),
    minzoom: 11.5,
    paint: {
      "fill-extrusion-height": ["case", selectedState, 0, height],
      "fill-extrusion-base": ["case", selectedState, 0, base],
      "fill-extrusion-color": [
        "interpolate", ["linear"], ["zoom"],
        14.5, officeColor(["get", "toneHex"]),
        16.5, officeColor(["get", "bodyHex"]),
      ],
      "fill-extrusion-vertical-gradient": true,
      "fill-extrusion-opacity": 1,
      "fill-extrusion-opacity-transition": { duration: 220, delay: 0 },
    },
  });

  map.addLayer({
    id: "vacant-buildings",
    type: "fill-extrusion",
    source: "buildings",
    filter: all(isVacant, solid),
    paint: {
      "fill-extrusion-height": height,
      "fill-extrusion-base": base,
      "fill-extrusion-color": plainGrey("topM"),
      "fill-extrusion-vertical-gradient": true,
      "fill-extrusion-opacity": 1,
    },
  });

  const hideCap: ExpressionSpecification = ["any", selectedState, dim];
  map.addLayer({
    id: "roof-caps",
    type: "fill-extrusion",
    source: "buildings",
    filter: all(isOrgSite, solid, capped),
    minzoom: 11.5,
    paint: {
      "fill-extrusion-base": ["case", hideCap, 0, height],
      "fill-extrusion-height": [
        "case",
        hideCap,
        0,
        ["+", height, ["case", hiring, 1.8, ROOF_CAP_M]],
      ],
      "fill-extrusion-color": [
        "case",
        hiring, "#30D158",
        hovered, ["get", "crownHex"],
        ["get", "roofHex"],
      ],
      "fill-extrusion-opacity": 1,
    },
  });

  // The inspected building has its own tiny GeoJSON source so selecting an
  // office never triggers setFilter worker rebuilds across all 746 buildings.
  map.addSource("selected-shell", {
    type: "geojson",
    maxzoom: 14,
    tolerance: 0.45,
    data: EMPTY_FC,
  });
  map.addLayer({
    id: "selected-shell",
    source: "selected-shell",
    type: "fill-extrusion",
    paint: {
      "fill-extrusion-height": height,
      "fill-extrusion-base": base,
      // In a 3D scene the selected tenant lights its windows. Keep exposed
      // terraces and setbacks neutral under the detailed roof geometry.
      "fill-extrusion-color": [
        "case",
        ["boolean", ["get", "landmarkView"], false],
        "#424E61",
        ["get", "selectedHex"],
      ],
      "fill-extrusion-vertical-gradient": true,
      "fill-extrusion-opacity": 1,
    },
  });

  map.addSource("floors", {
    type: "geojson",
    tolerance: 0.05,
    data: EMPTY_FC,
  });

  // The faceted tower lights its own windows. Retain the floor hit areas
  // for hover and click without writing rectangular slabs to the depth buffer.
  for (const hitOnly of [false, true]) {
    map.addLayer({
      id: hitOnly ? "tower-floors" : "selected-floors",
      source: "floors",
      type: "fill-extrusion",
      filter: ["==", ["get", "tower"], hitOnly],
      paint: {
        "fill-extrusion-base": ["get", "base"],
        "fill-extrusion-height": ["get", "top"],
        "fill-extrusion-color": ["get", "color"],
        "fill-extrusion-opacity": hitOnly ? 0 : 1,
      },
    });
  }

  // Invisible hit-target footprint for sculpted monuments (e.g. Transamerica Pyramid)
  // so clicking the pyramid selects its tenants (Coatue, etc.) cleanly without drawing
  // a flat box or creating an extra 2D terrain render-to-texture stack.
  map.addLayer({
    id: "sculpted-hit",
    type: "fill-extrusion",
    source: "buildings",
    filter: all(isSculpted, flat),
    paint: {
      "fill-extrusion-base": 0,
      "fill-extrusion-height": 1,
      "fill-extrusion-color": "#000000",
      "fill-extrusion-opacity": 0,
    },
  });

  // Never drawn (opacity 0 skips the draw and its depth), only hit-tested:
  // stand-ins for the tall hand-modeled landmarks, so a label behind
  // Salesforce Tower hides like one behind any other tower. The pyramid
  // tapers, so only its lower bulk counts.
  map.addLayer({
    id: "sculpted-occluder",
    type: "fill-extrusion",
    source: "buildings",
    filter: all(flat, [
      "in",
      ["get", "id"],
      ["literal", Object.keys(OCCLUDER_SHARE)],
    ]),
    paint: {
      "fill-extrusion-height": [
        "*",
        height,
        ["match", ["get", "id"], ...Object.entries(OCCLUDER_SHARE).flat(), 1],
      ] as unknown as ExpressionSpecification,
      "fill-extrusion-opacity": 0,
    },
  });

  // Crisp #FFFFFF architectural base frame around selected building (works on sculpted monuments too!)
  // Uses its own tiny GeoJSON source (empty when idle) so hovering buildings via
  // setFeatureState("buildings") never invalidates MapLibre's terrain RTT stack.
  map.addSource("selected-outline", {
    type: "geojson",
    data: EMPTY_FC,
  });
  map.addLayer(
    {
      id: "selected-outline",
      source: "selected-outline",
      type: "line",
      layout: {
        visibility: "none",
      },
      paint: {
        "line-color": "#FFFFFF",
        "line-width": 2.4,
        "line-opacity": outlineOpacity(map.getPitch()),
      },
    },
    beforeSymbols,
  );
  // A line on the ground draws through the buildings in front of it, so in
  // 3D it showed as a stray rectangle on their walls. The lit shell marks
  // the selection there; the outline is for the flat 2D view.
  let last = outlineOpacity(map.getPitch());
  map.on("pitch", () => {
    const next = outlineOpacity(map.getPitch());
    if (next === last || !map.getLayer("selected-outline")) return;
    last = next;
    map.setPaintProperty("selected-outline", "line-opacity", next);
    syncOutline(map, next);
  });
}

function outlineOpacity(pitch: number) {
  return +(0.96 * Math.max(0, 1 - pitch / 24)).toFixed(2);
}

const outlineVis = new WeakMap<CityMap, "visible" | "none">();

function syncOutline(map: CityMap, opacity = outlineOpacity(map.getPitch())) {
  if (!map.getLayer("selected-outline")) return;
  const next: "visible" | "none" =
    mapStates.get(map)?.selectedKey && opacity > 0 ? "visible" : "none";
  if (outlineVis.get(map) === next) return;
  outlineVis.set(map, next);
  map.setLayoutProperty("selected-outline", "visibility", next);
}

export function display(
  map: CityMap,
  sites: Site[],
  selected: Site[],
  lens: Lens,
  updateFacades: ReturnType<typeof facades>["update"],
  landmarkView = false,
) {
  const state = mapStates.get(map);
  if (!state) return;
  const ids = selected.map((b) => b.id);
  const nextKey = ids.join(",");
  const prevKey = state.selectedKey;
  const selectedSet = new Set(ids);
  const dimmed = new Set<string>();
  const hiringSites = new Set<string>();
  const multiFloorSelected = selected.some(
    (b) => b.tenants.length > 1 && b.tenants.some((t) => t.floors.length > 0),
  );
  const hasIds = ids.length > 0;
  const muted = landmarkView || hasIds;
  state.selectedKey = nextKey;

  for (const b of sites) {
    const { org, hire } = rank(b, lens);
    const isDim = !!lens.visible && !org;
    const isHire = !!lens.hiring && hire;
    const isSel = selectedSet.has(b.id);
    if (isDim && b.tenants.length) dimmed.add(b.id);
    if (isHire) hiringSites.add(b.id);
    const bits =
      (isDim ? 1 : 0) |
      (muted ? 2 : 0) |
      (isHire ? 4 : 0) |
      (isSel ? 8 : 0);
    if ((state.siteBits.get(b.id) ?? 0) !== bits) {
      state.siteBits.set(b.id, bits);
      map.setFeatureState(
        { source: "buildings", id: b.id },
        { dim: isDim, muted, hiring: isHire, selected: isSel },
      );
    }
  }

  if (!landmarkView) updateFacades(selectedSet, dimmed, hiringSites);

  const nextStreetVis: "visible" | "none" = landmarkView ? "none" : "visible";
  if (state.streetVis !== nextStreetVis) {
    state.streetVis = nextStreetVis;
    for (const id of ["street-names", "street-names-major"])
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", nextStreetVis);
  }
  const nextRoofVis: "visible" | "none" = landmarkView || hasIds ? "none" : "visible";
  if (state.roofVis !== nextRoofVis) {
    state.roofVis = nextRoofVis;
    map.setLayoutProperty("roof-caps", "visibility", nextRoofVis);
  }
  syncOutline(map);

  const nextOrder: "normal" | "cutaway" =
    hasIds && multiFloorSelected && !landmarkView ? "cutaway" : "normal";
  if (state.orderMode !== nextOrder) {
    state.orderMode = nextOrder;
    if (nextOrder === "cutaway") {
      // Draw the slabs before translucent buildings write depth. A slab
      // behind the shell would otherwise be queryable but invisible.
      map.moveLayer("selected-floors", "context-buildings");
    } else {
      map.moveLayer("context-buildings", "org-buildings");
      map.moveLayer("selected-floors");
      if (map.getLayer("sf-3d-landmarks")) map.moveLayer("sf-3d-landmarks");
      if (map.getLayer("facades")) map.moveLayer("facades");
    }
  }

  const nextShellOpacity = nextOrder === "cutaway" ? 0.42 : 1;
  if (state.shellOpacity !== nextShellOpacity) {
    state.shellOpacity = nextShellOpacity;
    map.setPaintProperty("selected-shell", "fill-extrusion-opacity", nextShellOpacity);
  }
  const nextOrgOpacity = hasIds ? 0.65 : 1;
  if (state.orgOpacity !== nextOrgOpacity) {
    state.orgOpacity = nextOrgOpacity;
    map.setPaintProperty("org-buildings", "fill-extrusion-opacity", nextOrgOpacity);
  }

  const nextShellKey = `${landmarkView ? "1" : "0"}:${nextKey}`;
  if (state.shellKey !== nextShellKey) {
    state.shellKey = nextShellKey;
    const features: GeoJSON.Feature[] = [];
    for (const id of ids) {
      const list = state.shellFeatures.get(id);
      if (!list) continue;
      for (const f of list) {
        features.push(
          landmarkView
            ? { ...f, properties: { ...f.properties, landmarkView: true } }
            : f,
        );
      }
    }
    map.getSource<GeoJSONSource>("selected-shell")?.setData(
      features.length ? { type: "FeatureCollection", features } : EMPTY_FC,
    );
  }

  if (nextKey !== prevKey) {
    map.getSource<GeoJSONSource>("selected-outline")?.setData(
      selected.length
        ? {
            type: "FeatureCollection",
            features: selected.map((b) => ({
              type: "Feature" as const,
              geometry: b.footprint,
              properties: {},
            })),
          }
        : EMPTY_FC,
    );
  }
}

const floorSeqs = new WeakMap<CityMap, number>();
const floorsNonEmpty = new WeakMap<CityMap, boolean>();

export function updateFloors(
  map: CityMap,
  selected: Site[],
  highlight?: string,
) {
  const showFloors = selected.filter(
    (b) =>
      (!OFFICE_TOWERS.has(b.id) || b.id === "b-535-mission-st") &&
      b.tenants.length > 1 &&
      b.tenants.some((t) => t.floors.length > 0),
  );
  const seq = (floorSeqs.get(map) ?? 0) + 1;
  floorSeqs.set(map, seq);
  if (!showFloors.length) {
    if (floorsNonEmpty.get(map)) {
      floorsNonEmpty.set(map, false);
      map.getSource<GeoJSONSource>("floors")?.setData(EMPTY_FC);
    }
    return;
  }
  import("./xray").then(({ slabs }) => {
    if (floorSeqs.get(map) !== seq) return;
    floorsNonEmpty.set(map, true);
    map.getSource<GeoJSONSource>("floors")?.setData(slabs(showFloors, highlight));
  }, () => {});
}
