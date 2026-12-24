/**
 * Makes room in the background city for newly mapped buildings, without
 * downloading and tracing all of San Francisco again (city.ts does that).
 *
 * Every mapped building in buildings.geojson that still has background city
 * standing on it is cut out of the tiles, by city.ts's own rules: a thin moat,
 * a sliver that is left over goes, a neighbour that lost a corner stays.
 * Buildings already cut out are left alone.
 *
 *   npx tsx scripts/pipeline/cut-city.ts   (after 05-build.ts)
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { VectorTile } from "@mapbox/vector-tile";
import { buffer } from "@turf/buffer";
import { bbox } from "@turf/bbox";
import { difference } from "@turf/difference";
import { feature, featureCollection } from "@turf/helpers";
import { intersect } from "@turf/intersect";
import Pbf from "pbf";
import vtpbf from "vt-pbf";

type Shape = GeoJSON.Polygon | GeoJSON.MultiPolygon;
type Ring = number[][];
const OUT = "public/city";
const MOAT_M = 0.6;
const EXTENT = 4096;
const DETAIL_Z = 14;

const parts = (g: Shape) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
function ringArea(r: Ring) {
  let a = 0;
  for (let i = 1; i < r.length; i++) a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1];
  return Math.abs(a / 2);
}
const area = (polys: Ring[][]) =>
  polys.reduce((s, [outer, ...holes]) => s + ringArea(outer) - holes.reduce((h, r) => h + ringArea(r), 0), 0);
const apart = (a: number[], b: number[]) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];

const sites = (
  JSON.parse(readFileSync("public/data/sf/buildings.geojson", "utf8")) as GeoJSON.FeatureCollection<Shape>
).features.map((f) => buffer(f, MOAT_M, { units: "meters" })!.geometry);

let changed = 0;
let removed = 0;
let trimmed = 0;
for (const file of readdirSync(OUT, { recursive: true, encoding: "utf8" })) {
  if (!file.endsWith(".pbf")) continue;
  const [z, x, y] = file.slice(0, -4).split("/").map(Number);
  // Tile units, square to the ground: everything below works in these.
  const project = ([lng, lat]: number[]) => {
    const r = (lat * Math.PI) / 180;
    const across = ((lng + 180) / 360) * 2 ** z - x;
    const down = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z - y;
    return [across * EXTENT, down * EXTENT];
  };
  const metre = (2 ** z * EXTENT) / (40_075_017 * Math.cos((37.77 * Math.PI) / 180));
  const cutters = sites
    .map((g) => {
      const shape = feature({
        type: "MultiPolygon" as const,
        coordinates: parts(g).map((p) => p.map((r) => r.map(project))),
      });
      return { shape, box: bbox(shape) };
    })
    .filter((c) => !apart(c.box, [-64, -64, EXTENT + 64, EXTENT + 64]));
  if (!cutters.length) continue;
  const layer = new VectorTile(new Pbf(new Uint8Array(readFileSync(`${OUT}/${file}`)))).layers.city;
  const features: { type: 3; geometry: Ring[]; tags: Record<string, unknown> }[] = [];
  let touched = false;
  for (let i = 0; i < layer.length; i++) {
    const f = layer.feature(i);
    const rings = f.loadGeometry().map((r) => r.map((p) => [p.x, p.y]));
    const keep = { type: 3 as const, geometry: rings, tags: f.properties };
    // Outer rings and holes wind opposite ways; the first ring is an outer one.
    const signed = (r: Ring) => r.reduce((a, p, k) => a + (k ? r[k - 1][0] * p[1] - p[0] * r[k - 1][1] : 0), 0);
    const polys: Ring[][] = [];
    for (const r of rings)
      if (!polys.length || signed(r) > 0 === signed(polys[0][0]) > 0) polys.push([r]);
      else polys[polys.length - 1].push(r);
    const whole = feature({ type: "MultiPolygon" as const, coordinates: polys });
    const box = bbox(whole);
    let shape: GeoJSON.Feature<Shape> | null = whole;
    for (const c of cutters) {
      if (!shape || apart(c.box, box)) continue;
      const shared = intersect(featureCollection<Shape>([whole, c.shape]));
      // Rounding leaves old cuts a hair inside their moat, more so on the overview's
      // 4 m grid: only a real overlap counts.
      const [least, share] = z < DETAIL_Z ? [60, 0.15] : [10, 0.04];
      const enough = Math.max(least * metre ** 2, share * area(c.shape.geometry.coordinates));
      if (!shared || area(parts(shared.geometry)) < enough) continue;
      shape = difference(featureCollection<Shape>([shape, c.shape]));
    }
    if (shape === whole) {
      features.push(keep);
      continue;
    }
    touched = true;
    const smallest = (z < DETAIL_Z ? 48 : 12) * metre ** 2;
    const left = shape ? parts(shape.geometry).filter((p) => area([p]) >= smallest) : [];
    if (z >= DETAIL_Z && area(left) < Math.max(15 * metre ** 2, 0.35 * area(polys))) {
      removed++;
      continue;
    }
    trimmed++;
    // The writer closes and winds nothing itself: outer rings one way, holes the other.
    const wind = (r: Ring, outer: boolean) => (signed(r) > 0 === outer ? r : [...r].reverse());
    features.push({
      ...keep,
      geometry: left.flatMap((p) => p.map((r, k) => wind(r.map((q) => q.map(Math.round)), k === 0))),
    });
  }
  if (!touched) continue;
  changed++;
  writeFileSync(`${OUT}/${file}`, vtpbf.fromGeojsonVt({ city: { features } }, { version: 2 }));
}
console.log(`${changed} tiles changed: ${removed} background buildings removed, ${trimmed} shapes trimmed`);
