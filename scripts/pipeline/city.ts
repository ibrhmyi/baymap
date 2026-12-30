/**
 * The rest of San Francisco, building by building at its measured height.
 *
 * Sources, in order of trust:
 *  1. DataSF Building Footprints (ynuv-fyni): all ~177,000 buildings as of
 *     2016, each with its median roof height above ground from the city's
 *     2010 LiDAR flight.
 *  2. OpenStreetMap (Overpass), only where the LiDAR median cannot be right:
 *     - towers modeled as building:part (a tower on a podium shares one
 *       footprint with it, and the footprint's median is the podium);
 *     - buildings finished after the flight, taller than what it saw.
 * Offices and landmarks modeled on their own are cut out, with a thin moat.
 *
 * Each building is its own feature, so on a hill it sits on its own patch of
 * ground instead of a whole block hanging off one point.
 *
 * From zoom 14 every building is its own feature. Below that (the whole
 * city in a tile or two) buildings are traced on a 4 m grid into shapes of
 * one height band each, so the overview stays solid and light.
 *
 *   npx tsx scripts/pipeline/city.ts → public/city/{z}/{x}/{y}.pbf (z11-15)
 *
 * Downloads are cached in .cache/city/ (delete it to refetch).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import geojsonvt from "geojson-vt";
import { contours } from "d3-contour";
import vtpbf from "vt-pbf";
import { buffer } from "@turf/buffer";
import { difference } from "@turf/difference";
import { feature, featureCollection } from "@turf/helpers";
import type { MercatorCoordinate } from "maplibre-gl";
import { islandLandmarks } from "../../src/lib/alcatraz";
import { ballpark } from "../../src/lib/ballpark";
import { civicCenter } from "../../src/lib/civicCenter";
import { ferryBuilding } from "../../src/lib/ferryBuilding";
import { coitTower, exploratorium } from "../../src/lib/northWaterfront";
import { sfmoma } from "../../src/lib/sfmoma";
import { thriveCity } from "../../src/lib/thriveCity";
import { paintedLadies } from "../../src/lib/steiner";
import { westernLandmarks } from "../../src/lib/westernLandmarks";
import { LANDMARK_BUILDERS, buildLandmarkGeometry } from "../../src/lib/landmarks3d";
import { LANDMARK_EXCLUSION_ZONES } from "./landmarkZones";

type Ring = [number, number][];
type Poly = Ring[];
type Building = { polys: Poly[]; h: number; b: number; src: string };

// The map's maxBounds (City.tsx).
const WEST = -122.56;
const EAST = -122.33;
const SOUTH = 37.68;
const NORTH = 37.84;
const MIN_Z = 11; // the map's minZoom is 11.5
const MAX_Z = 15; // overzoomed beyond
const DETAIL_Z = 14; // every building on its own from here
const CELL = 4; // metres, for the overview tiles
// Overview height bands (metres): a shape stands at the middle of its band.
const BANDS = [0, 4, 7, 10, 13, 17, 22, 28, 36, 46, 60, 78, 100, 130, 170, 220, 330];
const CACHE = ".cache/city";
const OUT = "public/city";
const UA = { "User-Agent": "baymap-data-pipeline" };
const STOREY = 3.2; // metres per level when OSM gives only levels
const MOAT_M = 0.6;

const M_LAT = 111_320;
const M_LNG = M_LAT * Math.cos((((NORTH + SOUTH) / 2) * Math.PI) / 180);

// ---------------------------------------------------------------- downloads

async function cached<T>(name: string, get: () => Promise<T>): Promise<T> {
  const path = `${CACHE}/${name}`;
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8"));
  const value = await get();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(path, JSON.stringify(value));
  return value;
}

type Footprint = {
  sf16_bldgid: string;
  hgt_mediancm?: string;
  hgt_maxcm?: string;
  shape: { type: "MultiPolygon"; coordinates: number[][][][] };
};

async function footprints(): Promise<Footprint[]> {
  const all: Footprint[] = [];
  for (let page = 0; ; page++) {
    const rows = await cached<Footprint[]>(`datasf-${page}.json`, async () => {
      const url =
        "https://data.sf.gov/resource/ynuv-fyni.json?$select=sf16_bldgid,hgt_mediancm,hgt_maxcm,shape" +
        `&$order=sf16_bldgid&$limit=50000&$offset=${page * 50000}`;
      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw Error(`DataSF ${res.status}`);
      return res.json();
    });
    all.push(...rows);
    if (rows.length < 50000) return all;
  }
}

type OsmElement = {
  type: "way" | "relation";
  id: number;
  tags: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
  members?: {
    role: string;
    geometry?: { lat: number; lon: number }[];
  }[];
};

/** Building parts, and buildings tall enough to matter, in 16 queries. */
async function osm(): Promise<OsmElement[]> {
  const [s0, w0, n0, e0] = [37.7, -122.52, 37.835, -122.355];
  const byId = new Map<string, OsmElement>();
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const b = [
        s0 + ((n0 - s0) * i) / 4,
        w0 + ((e0 - w0) * j) / 4,
        s0 + ((n0 - s0) * (i + 1)) / 4,
        w0 + ((e0 - w0) * (j + 1)) / 4,
      ].join(",");
      const tall = `(if: number(t["height"]) >= 12 || number(t["building:levels"]) >= 4)`;
      const query =
        `[out:json][timeout:180];(way["building:part"](${b});relation["building:part"](${b});` +
        `way["building"]${tall}(${b});relation["building"]${tall}(${b}););out tags geom;`;
      const json = await cached<{ elements: OsmElement[] }>(
        `osm-${i}${j}.json`,
        async () => {
          for (let attempt = 0; ; attempt++) {
            const res = await fetch("https://overpass-api.de/api/interpreter", {
              method: "POST",
              headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" },
              body: "data=" + encodeURIComponent(query),
            });
            if (res.ok) return res.json();
            if (attempt === 4) throw Error(`Overpass ${res.status}`);
            await new Promise((r) => setTimeout(r, 20_000));
          }
        },
      );
      for (const e of json.elements) byId.set(e.type + e.id, e);
    }
  return [...byId.values()];
}

// ---------------------------------------------------------------- landmarks

/**
 * The ground each modeled landmark stands on: the convex hull of its mesh
 * below 6 m. The city's own footprint there (Sutro Tower's base, the old
 * Transbay Terminal) would otherwise rise through the model. The bridges are
 * left out: they pass over streets and buildings.
 */
function landmarkGrounds(): GeoJSON.Polygon[] {
  const R = 6_371_008.8;
  const MC = {
    fromLngLat([lng, lat]: [number, number], alt = 0) {
      const y =
        (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360;
      return { x: (180 + lng) / 360, y, z: alt / (2 * Math.PI * R * Math.cos((lat * Math.PI) / 180)) };
    },
  } as unknown as typeof MercatorCoordinate;
  const { builder, ranges } = buildLandmarkGeometry(MC, [...LANDMARK_BUILDERS, ...ferryBuilding, ...coitTower, ...exploratorium, ...ballpark, ...civicCenter, ...sfmoma, ...thriveCity, ...paintedLadies, ...westernLandmarks, ...islandLandmarks]);
  const S = builder.solid;
  const out: GeoJSON.Polygon[] = [];
  for (const r of ranges) {
    if (/bridge/i.test(r.name)) continue;
    const pts: [number, number][] = [];
    for (let v = r.start; v < r.end; v++) {
      // Vertices are stored as offsets from the builder's origin.
      const x = S[v * 14] + builder.origin.x;
      const y = S[v * 14 + 1] + builder.origin.y;
      const z = S[v * 14 + 2];
      const lng = x * 360 - 180;
      const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
      if (z * 2 * Math.PI * R * Math.cos((lat * Math.PI) / 180) < 6) pts.push([lng, lat]);
    }
    if (pts.length >= 3) out.push({ type: "Polygon", coordinates: [hull(pts)] });
  }
  return out;
}

/** Monotone-chain convex hull, closed and counter-clockwise. */
function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  const ring = [...half(p), ...half([...p].reverse())];
  return [...ring, ring[0]];
}

// ----------------------------------------------------------------- geometry

const xy = ([lng, lat]: number[]) => [(lng - WEST) * M_LNG, (NORTH - lat) * M_LAT];

function ringArea(ring: number[][]) {
  let a = 0;
  for (let i = 1; i < ring.length; i++) {
    const [x0, y0] = xy(ring[i - 1]);
    const [x1, y1] = xy(ring[i]);
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a / 2);
}
const polyArea = (p: Poly) =>
  ringArea(p[0]) - p.slice(1).reduce((s, r) => s + ringArea(r), 0);
const area = (polys: Poly[]) => polys.reduce((s, p) => s + polyArea(p), 0);

function inRing(p: number[], ring: number[][]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    if (
      ring[i][1] > p[1] !== ring[j][1] > p[1] &&
      p[0] <
        ((ring[j][0] - ring[i][0]) * (p[1] - ring[i][1])) /
          (ring[j][1] - ring[i][1]) +
          ring[i][0]
    )
      hit = !hit;
  return hit;
}
const inPoly = (p: number[], [outer, ...holes]: Poly) =>
  inRing(p, outer) && !holes.some((h) => inRing(p, h));

function centroid(polys: Poly[]): [number, number] {
  let x = 0;
  let y = 0;
  let n = 0;
  for (const p of polys)
    for (const [lng, lat] of p[0].slice(0, -1)) {
      x += lng;
      y += lat;
      n++;
    }
  return [x / n, y / n];
}

function bboxOf(polys: Poly[]) {
  let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of polys)
    for (const [x, y] of p[0]) {
      w = Math.min(w, x);
      e = Math.max(e, x);
      s = Math.min(s, y);
      n = Math.max(n, y);
    }
  return [w, s, e, n];
}

/** Buckets of ~100 m, for finding what stands at a point. */
class Index<T> {
  private cells = new Map<number, T[]>();
  private key = (i: number, j: number) => i * 100_000 + j;
  private cell = (lng: number, lat: number) => [
    Math.floor(((lng - WEST) * M_LNG) / 100),
    Math.floor(((NORTH - lat) * M_LAT) / 100),
  ];
  add(item: T, [w, s, e, n]: number[]) {
    const [i0, j1] = this.cell(w, s);
    const [i1, j0] = this.cell(e, n);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const k = this.key(i, j);
        (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(item);
      }
  }
  near([lng, lat]: number[]): T[] {
    const [i, j] = this.cell(lng, lat);
    return this.cells.get(this.key(i, j)) ?? [];
  }
  overlapping([w, s, e, n]: number[]): Set<T> {
    const out = new Set<T>();
    const [i0, j1] = this.cell(w, s);
    const [i1, j0] = this.cell(e, n);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (const t of this.cells.get(this.key(i, j)) ?? []) out.add(t);
    return out;
  }
}

function metres(value?: string) {
  if (!value) return undefined;
  const m = value.trim().match(/^([\d.]+)\s*(m|ft|feet|')?$/i);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return undefined;
  return m[2] && /^(ft|feet|')$/i.test(m[2]) ? n * 0.3048 : n;
}

/** OSM top and bottom in metres above ground, or undefined if unknown. */
function heights(tags: Record<string, string>) {
  const levels = Number(tags["building:levels"]);
  const top =
    metres(tags.height) ??
    (Number.isFinite(levels) && levels > 0
      ? levels * STOREY + (metres(tags["roof:height"]) ?? 0)
      : undefined);
  const minLevel = Number(tags["building:min_level"]);
  const bottom =
    metres(tags.min_height) ??
    (Number.isFinite(minLevel) && minLevel > 0 ? minLevel * STOREY : 0);
  return top && top > bottom ? { top, bottom } : undefined;
}

function osmPolys(e: OsmElement): Poly[] {
  const ring = (g: { lat: number; lon: number }[]): Ring => {
    const r = g.map(({ lat, lon }) => [lon, lat] as [number, number]);
    const [a, b] = [r[0], r[r.length - 1]];
    if (a[0] !== b[0] || a[1] !== b[1]) r.push(a);
    return r;
  };
  const closed = (r: Ring) => r.length >= 4;
  if (e.type === "way") return e.geometry ? [[ring(e.geometry)]].filter((p) => closed(p[0])) : [];
  // Multipolygon relations: outers, each with the inners that fall inside.
  const outers = (e.members ?? [])
    .filter((m) => m.role === "outer" && m.geometry)
    .map((m) => ring(m.geometry!))
    .filter(closed);
  const inners = (e.members ?? [])
    .filter((m) => m.role === "inner" && m.geometry)
    .map((m) => ring(m.geometry!))
    .filter(closed);
  return outers.map((o) => [o, ...inners.filter((i) => inRing(i[0], o))]);
}

// --------------------------------------------------------------------- main

async function main() {
  const rows = await footprints();
  console.log(rows.length, "DataSF footprints");

  // 1. Every footprint at its LiDAR median.
  type Site = Building & { max: number; osm: OsmElement[] };
  const sites: Site[] = [];
  const siteIndex = new Index<Site>();
  let slivers = 0;
  for (const r of rows) {
    const h = Number(r.hgt_mediancm) / 100;
    const polys = r.shape.coordinates as Poly[];
    if (!(h > 0) || !polys.length) continue;
    // A sliver under 40 m² "taller" than 30 m is not a building: a tower leg
    // (Sutro Tower) or the edge of a neighbour's facade caught by the LiDAR.
    if (h > 30 && area(polys) < 40) {
      slivers++;
      continue;
    }
    const site: Site = {
      polys,
      h,
      b: 0,
      max: Number(r.hgt_maxcm) / 100,
      src: "lidar",
      osm: [],
    };
    sites.push(site);
    siteIndex.add(site, bboxOf(polys));
  }

  console.log(slivers, "LiDAR slivers dropped");

  // 2. OpenStreetMap, attached to the footprint it stands in.
  const elements = await osm();
  const parts: OsmElement[] = [];
  const outlines: OsmElement[] = [];
  for (const e of elements) (e.tags["building:part"] ? parts : outlines).push(e);
  // An outline that has parts is drawn by its parts (OSM's convention).
  const partIndex = new Index<[number, number]>();
  for (const p of parts) {
    const polys = osmPolys(p);
    if (polys.length) {
      const c = centroid(polys);
      partIndex.add(c, [c[0], c[1], c[0], c[1]]);
    }
  }
  const extra: Building[] = [];
  const log = { towers: 0, rebuilt: 0, added: 0, podiums: 0, crowns: 0 };
  for (const e of [...parts, ...outlines]) {
    const polys = osmPolys(e);
    const hs = heights(e.tags);
    if (!polys.length || !hs) continue;
    if (!e.tags["building:part"]) {
      const hasParts = [...partIndex.overlapping(bboxOf(polys))].some((c) =>
        polys.some((p) => inPoly(c, p)),
      );
      if (hasParts) continue;
    }
    const c = centroid(polys);
    const home = siteIndex.near(c).find((s) => s.polys.some((p) => inPoly(c, p)));
    if (home) home.osm.push(e);
    else if (hs.bottom === 0 && area(polys) >= 30) {
      // Built since the footprints were drawn.
      extra.push({ polys, h: hs.top, b: 0, src: "osm" });
      log.added++;
    }
  }

  // 3. Where OSM knows better than the median.
  const buildings: Building[] = [...extra];
  const podiums: Site[] = [];
  for (const site of sites) {
    const osmParts = site.osm.filter((e) => e.tags["building:part"]);
    const tallest = Math.max(0, ...site.osm.map((e) => heights(e.tags)!.top));
    // A tower on a podium: the footprint's highest returns stand well above
    // its median. Draw the parts OSM models, over the podium at its median.
    const tower = site.max - site.h > 12 && site.max > 25;
    if (osmParts.length && (tower || tallest > site.h + 8)) {
      buildings.push(site);
      for (const e of osmParts) {
        const hs = heights(e.tags)!;
        if (hs.top <= site.h + 1) continue; // inside the podium already
        buildings.push({ polys: osmPolys(e), h: hs.top, b: hs.bottom, src: "osm-part" });
      }
      log.towers++;
      continue;
    }
    // A tower OSM maps as its own building inside the podium's footprint
    // (Infinity, MIRA): draw it over the podium.
    const towersInside = tower
      ? site.osm.filter((e) => {
          const top = heights(e.tags)!.top;
          return (
            !e.tags["building:part"] &&
            top > site.h + 8 &&
            area(osmPolys(e)) < 0.8 * area(site.polys)
          );
        })
      : [];
    if (towersInside.length) {
      buildings.push(site);
      for (const e of towersInside)
        buildings.push({ polys: osmPolys(e), h: heights(e.tags)!.top, b: 0, src: "osm" });
      log.towers++;
      continue;
    }
    const outline = site.osm.find((e) => !e.tags["building:part"]);
    const hs = outline && heights(outline.tags);
    if (outline && hs && hs.top > site.h + 10 && !tower) {
      // Rebuilt taller since the 2010 flight.
      const polys = osmPolys(outline);
      if (area(polys) >= 0.5 * area(site.polys)) {
        buildings.push({ polys, h: hs.top, b: 0, src: "osm" });
        log.rebuilt++;
        continue;
      }
    }
    // A tower's crown and mechanical floors pull its published height above
    // its median roof (Millennium Tower: median 176 m, 197 m tall). Take
    // OSM's height when the LiDAR peak bears it out and it is no podium
    // mix-up (within 35% of the median).
    const top = hs?.top;
    if (
      outline &&
      top &&
      top > site.h &&
      top <= Math.min(site.max + 5, site.h * 1.35) &&
      area(osmPolys(outline)) >= 0.8 * area(site.polys)
    ) {
      buildings.push({ ...site, h: top, src: "lidar+osm" });
      log.crowns++;
      continue;
    }
    if (tower) {
      log.podiums++;
      podiums.push(site);
    }
    buildings.push(site);
  }
  console.log(
    `${log.towers} towers drawn from OSM, ${log.rebuilt} rebuilt taller,`,
    `${log.added} added since 2016, ${log.crowns} roofs raised to OSM's height,`,
    `${log.podiums} podium footprints left at their median`,
  );

  // The tallest of those, for a person to check against OSM.
  for (const p of podiums.sort((a, b) => b.max - a.max).slice(0, 8)) {
    const named = p.osm.map((e) => `${e.tags.name ?? "?"} ${heights(e.tags)!.top.toFixed(0)}`);
    console.log(
      `  podium ${p.h.toFixed(0)} m, LiDAR peak ${p.max.toFixed(0)} m at`,
      centroid(p.polys).map((v) => v.toFixed(5)).join(","),
      named.length ? `· OSM: ${named.join("; ")}` : "",
    );
  }

  // 4. Cut out the offices and landmarks that are modeled on their own.
  const sitesFile = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  ) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  type Cutter = {
    poly: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
    box: number[];
  };
  const cutIndex = new Index<Cutter>();
  const zones: (GeoJSON.Polygon | GeoJSON.MultiPolygon)[] = [
    ...sitesFile.features.map((f) => f.geometry),
    ...LANDMARK_EXCLUSION_ZONES.geometry.coordinates.map(
      (c) => ({ type: "Polygon", coordinates: c }) as GeoJSON.Polygon,
    ),
    ...landmarkGrounds(),
  ];
  for (const g of zones) {
    const poly = buffer(feature(g), MOAT_M / 1000, { units: "kilometers" })!;
    const polys = (
      poly.geometry.type === "Polygon" ? [poly.geometry.coordinates] : poly.geometry.coordinates
    ) as Poly[];
    const c = { poly, box: bboxOf(polys) };
    cutIndex.add(c, c.box);
  }
  let removed = 0;
  let trimmed = 0;
  const kept: Building[] = [];
  for (const bld of buildings) {
    const box = bboxOf(bld.polys);
    const hits = [...cutIndex.overlapping(box)].filter(
      (c) => c.box[0] < box[2] && c.box[2] > box[0] && c.box[1] < box[3] && c.box[3] > box[1],
    );
    if (!hits.length) {
      kept.push(bld);
      continue;
    }
    let shape: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon> | null = feature({
      type: "MultiPolygon",
      coordinates: bld.polys,
    });
    for (const c of hits) {
      if (!shape) break;
      shape = difference(featureCollection([shape, c.poly]));
    }
    const before = area(bld.polys);
    const polys = !shape
      ? []
      : (
          (shape.geometry.type === "Polygon"
            ? [shape.geometry.coordinates]
            : shape.geometry.coordinates) as Poly[]
        ).filter((p) => polyArea(p) >= 12);
    const after = area(polys);
    // What survives is a sliver of a shared wall or the company's own
    // footprint: drop it. A neighbour that only lost a corner stays.
    if (after < 15 || after < before * 0.35) {
      removed++;
      continue;
    }
    if (after < before - 0.5) trimmed++;
    kept.push({ ...bld, polys });
  }
  console.log(`${removed} footprints under offices and landmarks removed, ${trimmed} trimmed`);

  // 5. The overview: buildings traced into one shape per height band.
  const GW = Math.ceil(((EAST - WEST) * M_LNG) / CELL);
  const GH = Math.ceil(((NORTH - SOUTH) * M_LAT) / CELL);
  const grid = new Uint8Array(GW * GH);
  const band = (h: number) => {
    let k = 1;
    while (k < BANDS.length - 1 && h >= BANDS[k]) k++;
    return k;
  };
  for (const bld of kept) {
    const v = band(bld.h);
    for (const [outer, ...holes] of bld.polys) {
      const rings = [outer, ...holes].map((r) =>
        r.map(([lng, lat]) => [((lng - WEST) * M_LNG) / CELL, ((NORTH - lat) * M_LAT) / CELL]),
      );
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const r of rings)
        for (const [, y] of r) {
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
      for (let row = Math.max(0, Math.floor(y0)); row <= Math.min(GH - 1, Math.ceil(y1)); row++) {
        const cy = row + 0.5;
        const xs: number[] = [];
        for (const r of rings)
          for (let i = 1; i < r.length; i++) {
            const [ax, ay] = r[i - 1];
            const [bx, by] = r[i];
            if (ay > cy !== by > cy) xs.push(ax + ((cy - ay) * (bx - ax)) / (by - ay));
          }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2)
          for (
            let col = Math.max(0, Math.round(xs[i]));
            col < Math.min(GW, Math.round(xs[i + 1]));
            col++
          )
            if (grid[row * GW + col] < v) grid[row * GW + col] = v;
      }
    }
  }
  const overview: GeoJSON.Feature[] = [];
  const mask = new Float32Array(GW * GH);
  for (let v = 1; v < BANDS.length; v++) {
    let any = false;
    for (let i = 0; i < grid.length; i++) {
      mask[i] = grid[i] === v ? 1 : 0;
      any ||= grid[i] === v;
    }
    if (!any) continue;
    const [layer] = contours().size([GW, GH]).thresholds([0.5])(
      mask as unknown as number[],
    );
    const h = (BANDS[v - 1] + BANDS[v]) / 2;
    for (const polygon of layer.coordinates) {
      const rings = (polygon as number[][][]).map((r) =>
        r.map(([x, y]) => [WEST + (x * CELL) / M_LNG, NORTH - (y * CELL) / M_LAT]),
      );
      if (ringArea(rings[0]) < 3 * CELL * CELL) continue;
      overview.push({
        type: "Feature",
        properties: { h },
        geometry: { type: "Polygon", coordinates: rings },
      });
    }
  }

  // 6. Vector tiles.
  const collection: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: kept.map((bld) => ({
      type: "Feature",
      properties: {
        h: Math.round(bld.h * 10) / 10,
        ...(bld.b > 0 ? { b: Math.round(bld.b * 10) / 10 } : {}),
      },
      geometry: { type: "MultiPolygon", coordinates: bld.polys },
    })),
  };
  const options = { indexMaxPoints: 0, extent: 4096, buffer: 16 };
  // Keep maxZoom one level above the highest extracted zoom: geojson-vt sets
  // simplification tolerance to 0 at z === maxZoom, which previously exploded
  // z13 4 m contour staircases to 2.02M points (4x heavier per tile than z14).
  const detail = geojsonvt(collection, {
    ...options,
    maxZoom: MAX_Z + 1,
    indexMaxZoom: MAX_Z,
    tolerance: 2,
  });
  const coarse = geojsonvt(
    { type: "FeatureCollection", features: overview },
    { ...options, maxZoom: DETAIL_Z, indexMaxZoom: DETAIL_Z - 1, tolerance: 3 },
  );
  rmSync(OUT, { recursive: true, force: true });
  const tx = (lng: number, z: number) => Math.floor(((lng + 180) / 360) * 2 ** z);
  const ty = (lat: number, z: number) => {
    const r = (lat * Math.PI) / 180;
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
  };
  let files = 0;
  let bytes = 0;
  let gz = 0;
  let largest = 0;
  for (let z = MIN_Z; z <= MAX_Z; z++)
    for (let x = tx(WEST, z); x <= tx(EAST, z); x++)
      for (let y = ty(NORTH, z); y <= ty(SOUTH, z); y++) {
        const tile = (z < DETAIL_Z ? coarse : detail).getTile(z, x, y);
        if (!tile || !tile.features.length) continue;
        const pbf = Buffer.from(vtpbf.fromGeojsonVt({ city: tile }, { version: 2 }));
        mkdirSync(`${OUT}/${z}/${x}`, { recursive: true });
        writeFileSync(`${OUT}/${z}/${x}/${y}.pbf`, pbf);
        files++;
        bytes += pbf.length;
        const g = gzipSync(pbf).length;
        gz += g;
        largest = Math.max(largest, g);
      }
  console.log(
    `${kept.length} buildings (${overview.length} overview shapes) in ${files} tiles: ${(bytes / 1e6).toFixed(1)} MB,`,
    `${(gz / 1e6).toFixed(1)} MB gzipped, largest tile ${(largest / 1e3).toFixed(0)} KB gzipped`,
  );
}

main();
