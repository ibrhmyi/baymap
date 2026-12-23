/**
 * San Francisco's ground, as elevation tiles the map drapes everything on.
 *
 * Source: AWS Terrain Tiles (Terrarium encoding; in San Francisco from
 * USGS 3DEP lidar), zoom 10-15 (~4 m per pixel at 15) over the map's
 * bounds. They carry Bay bathymetry, so water would sag into a bowl
 * and the Golden Gate span over a 100 m trench: everything below sea level
 * is set to 0 m. Elevation is kept to 1/8 m so the tiles compress, and
 * saved as lossless WebP in public/terrain/{z}/{x}/{y}.webp.
 *
 * Run: npx tsx scripts/pipeline/terrain.ts
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import sharp from "sharp";
import { MercatorCoordinate } from "maplibre-gl";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { coast, islandCenter, shoreAngle } from "../../src/lib/islandShore";
import { westSpanPiers } from "./landmarkZones";

const BOUNDS = { west: -122.56, south: 37.68, east: -122.33, north: 37.84 };
const MIN_Z = 10;
const MAX_Z = 15;
const SOURCE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const OUT = "public/terrain";

const tileX = (lng: number, z: number) =>
  Math.floor(((lng + 180) / 360) * 2 ** z);
const tileY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z,
  );
};

// The lidar captures parts of the five offshore Bay Bridge foundations
// as terrain. That lifts the basemap's I-80 markings above the water,
// through the piers that we model in 3D. Restore sea level only around
// those footprints, well clear of the Embarcadero and Yerba Buena Island.
function clearPierGround(data: Buffer, z: number, x: number, y: number) {
  const pixels = 256 * 2 ** z;
  let changed = false;
  for (const [lng, lat] of westSpanPiers) {
    const angle = lat * Math.PI / 180;
    const cx = pixels * (lng + 180) / 360 - x * 256 - .5;
    const cy = pixels * (1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2 - y * 256 - .5;
    const radius = 65 * pixels / (40030229 * Math.cos(angle));
    for (let v = Math.max(0, Math.ceil(cy - radius)); v <= Math.min(255, cy + radius); v++) {
      for (let u = Math.max(0, Math.ceil(cx - radius)); u <= Math.min(255, cx + radius); u++) {
        if (Math.hypot(u - cx, v - cy) > radius) continue;
        const offset = (v * 256 + u) * 3;
        if (data.readUIntBE(offset, 3) === 0x800000) continue;
        data.writeUIntBE(0x800000, offset, 3);
        changed = true;
      }
    }
  }
  return changed;
}

// The DEM averages steep cliff faces into the surrounding water. Stop
// that skirt at the mapped shore so it doesn't hide the rocks at low tide.
// The box below contains only Alcatraz and the adjacent open water.
const island = MercatorCoordinate.fromLngLat(islandCenter);
const shore = {
  type: "Polygon" as const,
  coordinates: [[...coast, [136, 111], [85, 118], coast[0]]],
};

// Blend the last few metres of terrain into the solid cliff. This keeps
// coarse triangles under the irregular exposed face at the waterline.
function cliffLimit(east: number, north: number) {
  let limit = Infinity;
  for (let i = 1; i < coast.length; i++) {
    const [x, y, z] = coast[i - 1];
    const [endX, endY, endZ] = coast[i];
    const dx = endX - x;
    const dy = endY - y;
    const t = Math.max(0, Math.min(1,
      ((east - x) * dx + (north - y) * dy) / (dx * dx + dy * dy),
    ));
    const distance = Math.hypot(x + t * dx - east, y + t * dy - north);
    if (distance >= 12) continue;
    const ridge = z + t * (endZ - z);
    limit = Math.min(limit, ridge * Math.max(0, distance - 1) / 8);
  }
  return limit;
}

function clearIslandWater(data: Buffer, z: number, x: number, y: number) {
  if (z < 14) return false;
  const pixels = 256 * 2 ** z;
  const scale = pixels * island.meterInMercatorCoordinateUnits();
  const angle = shoreAngle * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let changed = false;
  for (let v = 0; v < 256; v++) {
    const north = (island.y * pixels - y * 256 - v - .5) / scale;
    if (Math.abs(north) > 350) continue;
    for (let u = 0; u < 256; u++) {
      const east = (x * 256 + u + .5 - island.x * pixels) / scale;
      if (Math.abs(east) > 350) continue;
      const offset = (v * 256 + u) * 3;
      const value = data.readUIntBE(offset, 3);
      if (value === 0x800000) continue;
      const point: [number, number] = [east * cos + north * sin, north * cos - east * sin];
      const height = booleanPointInPolygon(point, shore) ? cliffLimit(...point) : 0;
      const cap = 0x800000 + Math.round(height * 8) * 32;
      if (value <= cap) continue;
      data.writeUIntBE(cap, offset, 3);
      changed = true;
    }
  }
  return changed;
}

async function get(url: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, {
      headers: { "User-Agent": "baymap-data-pipeline" },
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  throw Error("Terrain tile failed: " + url);
}

async function tile(z: number, x: number, y: number) {
  const path = `${OUT}/${z}/${x}/${y}.webp`;
  const cached = existsSync(path);
  const nearIsland = z >= 14 && Math.abs(tileX(islandCenter[0], z) - x) <= 1 &&
    Math.abs(tileY(islandCenter[1], z) - y) <= 1;
  if (cached && !nearIsland && !westSpanPiers.some(([lng, lat]) =>
    Math.abs(tileX(lng, z) - x) <= 1 && Math.abs(tileY(lat, z) - y) <= 1)) return 0;
  const input = cached ? path : await get(`${SOURCE}/${z}/${x}/${y}.png`);
  const { data, info } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    let m = data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768;
    m = Math.max(0, Math.round(m * 8) / 8);
    const v = m + 32768;
    data[i] = Math.floor(v / 256);
    data[i + 1] = Math.floor(v) % 256;
    data[i + 2] = Math.round((v % 1) * 256);
  }
  const islandChanged = nearIsland && clearIslandWater(data, z, x, y);
  if (!clearPierGround(data, z, x, y) && !islandChanged && cached) return 0;
  const out = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 3 },
  })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
  mkdirSync(`${OUT}/${z}/${x}`, { recursive: true });
  writeFileSync(path, out);
  return out.byteLength;
}

async function main() {
  let bytes = 0;
  let count = 0;
  for (let z = MIN_Z; z <= MAX_Z; z++) {
    const jobs: [number, number][] = [];
    for (let x = tileX(BOUNDS.west, z); x <= tileX(BOUNDS.east, z); x++)
      for (let y = tileY(BOUNDS.north, z); y <= tileY(BOUNDS.south, z); y++)
        jobs.push([x, y]);
    for (let i = 0; i < jobs.length; i += 8) {
      const sizes = await Promise.all(
        jobs.slice(i, i + 8).map(([x, y]) => tile(z, x, y)),
      );
      bytes += sizes.reduce((a, b) => a + b, 0);
    }
    count += jobs.length;
    console.log("z" + z, jobs.length, "tiles;", (bytes / 1e6).toFixed(1), "MB so far");
  }
  console.log(count, "tiles,", (bytes / 1e6).toFixed(1), "MB");
}
main();
