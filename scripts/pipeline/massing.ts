/**
 * Real massing for mapped buildings: podiums, setbacks and tower tops from
 * OpenStreetMap building parts, read from the same OpenFreeMap vector tiles
 * the map draws. A building keeps its single DataSF prism unless OSM models
 * it as several parts of different heights.
 *
 *   npx tsx scripts/pipeline/massing.ts         → data/sf/massing.json
 *   npx tsx scripts/pipeline/massing.ts id id   the same, reading only these buildings again
 */
import { readFileSync, writeFileSync } from "node:fs";
import Pbf from "pbf";
import { VectorTile } from "@mapbox/vector-tile";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { pointOnFeature } from "@turf/point-on-feature";

type Ring = [number, number][];
type Poly = Ring[];
export type Part = { polygon: Poly; base: number; top: number };

/**
 * 345 California: OSM draws its two spires as 212 m antennas from the ground
 * up, and the city's 189 m is the roof beneath them. They, and the glass
 * bridges between its towers, are modelled in src/lib/californiaCenter.ts.
 */
const SPIRES = "b-345-california-st";

/**
 * Two Embarcadero Center: the city surveys the tower, its two blocks of shops
 * and the walkways between as one outline. Only the three slabs of the tower
 * rise to its height; src/lib/financialDistrict.ts models the rest.
 */
const SLABS = "b-201-clay-st";

/**
 * The Canyon: OpenStreetMap gives its base in storeys, five and two, and the
 * tiles make them too high. At the 3.2 m a storey of city.ts they fit under
 * its model, src/lib/canyon.ts, as the background city's own blocks did.
 */
const CANYON = "b-1011-3rd-st";

const Z = 14;
const tileX = (lng: number) => Math.floor(((lng + 180) / 360) * 2 ** Z);
const tileY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** Z,
  );
};
const M_LAT = 111_320;
const M_LNG = M_LAT * Math.cos((37.78 * Math.PI) / 180);
function area(ring: Ring) {
  let a = 0;
  for (let i = 1; i < ring.length; i++)
    a +=
      ring[i - 1][0] * M_LNG * ring[i][1] * M_LAT -
      ring[i][0] * M_LNG * ring[i - 1][1] * M_LAT;
  return Math.abs(a / 2);
}
const round = (ring: Ring): Ring =>
  ring.map(([x, y]) => [+x.toFixed(7), +y.toFixed(7)]);

async function main() {
  const meta = await (
    await fetch("https://tiles.openfreemap.org/planet")
  ).json();
  const template: string = meta.tiles[0];
  const only = new Set(process.argv.slice(2));
  const sites = (
    JSON.parse(readFileSync("public/data/sf/buildings.geojson", "utf8")).features as GeoJSON.Feature<
      GeoJSON.Polygon | GeoJSON.MultiPolygon,
      { id: string; heightM: number }
    >[]
  ).filter((f) => !only.size || only.has(f.properties.id));

  const tiles = new Map<string, { x: number; y: number; parts: Part[] }>();
  const tileOf = (s: (typeof sites)[number]) => {
    const rings =
      s.geometry.type === "Polygon"
        ? s.geometry.coordinates
        : s.geometry.coordinates.flat();
    const pts = rings.flat();
    const xs = new Set(pts.map((p) => tileX(p[0])));
    const ys = new Set(pts.map((p) => tileY(p[1])));
    // A building cut by a tile edge arrives in clipped pieces: keep its prism.
    if (xs.size > 1 || ys.size > 1) return undefined;
    return [...xs][0] + "/" + [...ys][0];
  };
  for (const s of sites) {
    const key = tileOf(s);
    if (key && !tiles.has(key)) {
      const [x, y] = key.split("/").map(Number);
      tiles.set(key, { x, y, parts: [] });
    }
  }
  console.log(tiles.size, "tiles");
  for (const t of tiles.values()) {
    const url = template
      .replace("{z}", String(Z))
      .replace("{x}", String(t.x))
      .replace("{y}", String(t.y));
    const res = await fetch(url);
    if (!res.ok) throw Error(url + " " + res.status);
    const layer = new VectorTile(
      new Pbf(new Uint8Array(await res.arrayBuffer())),
    ).layers.building;
    for (let i = 0; layer && i < layer.length; i++) {
      const f = layer.feature(i);
      if (f.properties.hide_3d) continue;
      const g = f.toGeoJSON(t.x, t.y, Z).geometry;
      const polys =
        g.type === "Polygon"
          ? [g.coordinates]
          : g.type === "MultiPolygon"
            ? g.coordinates
            : [];
      for (const polygon of polys)
        t.parts.push({
          polygon: polygon as Poly,
          base: Number(f.properties.render_min_height ?? 0),
          top: Number(f.properties.render_height ?? 0),
        });
    }
  }

  const out: Record<string, Part[]> = only.size
    ? JSON.parse(readFileSync("data/sf/massing.json", "utf8")).buildings
    : {};
  for (const s of sites) {
    const key = tileOf(s);
    if (!key) continue;
    const footprintArea = (
      s.geometry.type === "Polygon"
        ? [s.geometry.coordinates]
        : s.geometry.coordinates
    ).reduce((sum, p) => sum + area(p[0] as Ring), 0);
    const inside = tiles
      .get(key)!
      .parts.filter(
        (p) =>
          p.top > p.base &&
          booleanPointInPolygon(
            pointOnFeature({ type: "Polygon", coordinates: p.polygon }),
            s.geometry,
          ),
      );
    if (inside.length < 2) continue;
    if (s.properties.id === SPIRES) {
      const solid = inside.filter((p) => area(p.polygon[0]) > 10);
      inside.splice(0, inside.length, ...solid);
      // The bridges start above the block's highest shoulder.
      const slim = solid.reduce((a, b) => (area(a.polygon[0]) < area(b.polygon[0]) ? a : b));
      slim.top = [...new Set(solid.map((p) => p.top))].sort((a, b) => b - a)[2];
    }
    if (s.properties.id === SLABS) {
      // The tiles give a part without a height a rough one: 29 of 31 storeys.
      const slabs = inside.filter((p) => p.top > 100);
      const high = Math.max(...slabs.map((p) => p.top));
      for (const p of slabs) if (p.top < high) p.top = (high * 29) / 31;
      inside.splice(0, inside.length, ...slabs);
    }
    if (s.properties.id === CANYON)
      for (const p of inside) if (p.top < 60) p.top = (p.top > 10 ? 5 : 2) * 3.2;
    const tops = inside.map((p) => p.top);
    const stepped =
      Math.max(...tops) - Math.min(...tops) >= 6 ||
      inside.some((p) => p.base > 0);
    if (!stepped) continue;
    const ground = inside
      .filter((p) => p.base === 0)
      .reduce((sum, p) => sum + area(p.polygon[0]), 0);
    if (s.properties.id !== SLABS && ground < 0.5 * footprintArea) continue;
    if (ground > 1.6 * footprintArea) continue;
    // Heights follow the city LiDAR survey; OSM supplies the proportions.
    const scale = s.properties.heightM / Math.max(...tops);
    if (scale < 0.6 || scale > 1.5) continue;
    out[s.properties.id] = inside
      .sort((a, b) => a.base - b.base || b.top - a.top)
      .map((p) => ({
        polygon: p.polygon.map(round),
        base: +(p.base * scale).toFixed(1),
        top: +(p.top * scale).toFixed(1),
      }));
  }
  writeFileSync(
    "data/sf/massing.json",
    JSON.stringify(
      {
        source: {
          label: "OpenStreetMap building parts via OpenFreeMap",
          url: template.replace(/\{z\}.*$/, ""),
          checkedAt: new Date().toISOString().slice(0, 10),
        },
        buildings: out,
      },
      null,
      1,
    ) + "\n",
  );
  console.log(Object.keys(out).length, "buildings with real massing");
  for (const [id, parts] of Object.entries(out).slice(0, 40))
    console.log(
      id.padEnd(32),
      parts.length,
      "parts",
      parts.map((p) => p.base + "-" + p.top).join(" "),
    );
}
main();
