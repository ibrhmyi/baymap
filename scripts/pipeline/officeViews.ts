import { readFileSync, existsSync } from "node:fs";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { pointOnFeature } from "@turf/point-on-feature";
import type { Polygon, MultiPolygon } from "geojson";
import { footprintRadius, wideLens, widePitch } from "../../src/lib/officeFraming";
import type { Point } from "../../src/lib/catalog";

type Block = {
  id?: string;
  ring: Point[];
  height: number;
  west: number;
  east: number;
  north: number;
  south: number;
  center: Point;
  radius: number;
};

const local = ([lng, lat]: number[]): Point => [
  (lng + 122.4) * 88000,
  (lat - 37.79) * 111195,
];

function block(ring: number[][], height: number, id?: string): Block {
  const points = ring.map(local);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const west = Math.min(...xs);
  const east = Math.max(...xs);
  const south = Math.min(...ys);
  const north = Math.max(...ys);
  return {
    id,
    height,
    ring: points,
    west,
    east,
    north,
    south,
    center: [(west + east) / 2, (north + south) / 2],
    radius: Math.hypot(east - west, north - south) / 2,
  };
}

// The immersive view includes ordinary buildings as well as the offices.
// Use the same z15 tiles as the renderer, once per build.
function readTile(x: number, y: number) {
  const path = `public/city/15/${x}/${y}.pbf`;
  const blocks: Block[] = [];
  if (!existsSync(path)) return blocks;
  const bytes = new Uint8Array(readFileSync(path));
  const layer = new VectorTile(new Pbf(bytes)).layers.city;
  for (let i = 0; i < (layer?.length ?? 0); i++) {
    const feature = layer.feature(i);
    const height = Number(feature.properties.h);
    if (!Number.isFinite(height) || height < 4) continue;
    const shape = feature.toGeoJSON(x, y, 15).geometry;
    if (shape.type === "Polygon")
      blocks.push(block(shape.coordinates[0], height));
    if (shape.type === "MultiPolygon")
      for (const polygon of shape.coordinates)
        blocks.push(block(polygon[0], height));
  }
  return blocks;
}

const samples = 11;

// Look across eleven vertical strips on the nearest facade. Project each
// nearby wall onto those strips and measure the fraction of wall it hides.
function sightlines(
  target: Block,
  center: Point,
  detailCenter: Point,
  radius: number,
  neighbors: Block[],
  floors: number,
) {
  const [x, y] = center;
  const far = Math.max(350, radius * 8);
  // Use the close-up field of view in landscape and portrait. At zoom 20
  // one metre is about 17 CSS pixels at San Francisco's latitude.
  const span = Math.max(26, Math.min(66, (10 * target.height) / floors));
  const tilt = 0.66 * target.height > radius ? 70 : 61;
  function camera(pitch: number, width: number, height: number, wide: boolean) {
    const angle = (pitch * Math.PI) / 180;
    if (wide) {
      const lens = wideLens(target.height, radius, pitch, width, height, height * 1.5);
      const range = (height * 1.5) / Math.min(17 / Math.SQRT2, lens.scale);
      return {
        distance: range * Math.sin(angle),
        eye: range * Math.cos(angle),
        halfField: width / (3 * height * Math.sin(angle)),
      };
    }
    const available = Math.min(
      1.25 * width,
      height - (width <= 700 ? 222 : 158),
    );
    const range = Math.max(
      (1.5 * height) / Math.min(17, available / span),
      (radius + 24) / Math.sin(angle),
    );
    const pivot = Math.max(
      0,
      0.66 * target.height - (0.55 * radius) / Math.tan(angle),
    );
    return {
      distance: Math.sin(angle) * range,
      eye: pivot + Math.cos(angle) * range,
      halfField: width / (3 * height * Math.sin(angle)),
    };
  }
  const walls = neighbors.filter((b) => {
    const reach = far + radius;
    return (
      b.id !== target.id &&
      b.east >= x - reach &&
      b.west <= x + reach &&
      b.south <= y + reach &&
      b.north >= y - reach
    );
  });
  const depth = new Float64Array(samples);
  const cover = new Float64Array(samples);

  function view(
    bearing: number,
    [x, y]: Point,
    { distance, eye, halfField }: ReturnType<typeof camera>,
  ) {
    const sin = Math.sin((bearing * Math.PI) / 180);
    const cos = Math.cos((bearing * Math.PI) / 180);
    const across = ([a, b]: Point) => (a - x) * cos - (b - y) * sin;
    const forward = ([a, b]: Point) => distance + (a - x) * sin + (b - y) * cos;
    const projection = target.ring.map((p) => across(p) / forward(p));
    // A portrait screen can show only the middle bays of a broad building.
    const left = Math.max(-halfField, Math.min(...projection));
    const width = Math.min(halfField, Math.max(...projection)) - left;
    const step = width / samples;
    if (step <= 0) return 1;
    depth.fill(Infinity);
    cover.fill(0);

    function trace(wall: Block) {
      let ax = across(wall.ring[0]);
      let ay = forward(wall.ring[0]);
      for (let k = 1; k < wall.ring.length; k++) {
        const bx = across(wall.ring[k]);
        const by = forward(wall.ring[k]);
        if (Math.max(ay, by) > 0 && Math.min(ay, by) < distance + radius) {
          // Clip at the eye before projecting, including walls that
          // cross the camera plane when the street is narrow.
          const a =
            ay > 0
              ? (ax / ay - left) / step
              : Math.sign(ax * by - bx * ay) * Infinity;
          const b =
            by > 0
              ? (bx / by - left) / step
              : Math.sign(bx * ay - ax * by) * Infinity;
          const start = Math.max(0, Math.ceil(Math.min(a, b) - 0.5));
          const end = Math.min(samples, Math.ceil(Math.max(a, b) - 0.5));
          for (let j = start; j < end; j++) {
            const ray = left + step * (j + 0.5);
            const hit = (ax * by - bx * ay) / (ax - bx + ray * (by - ay));
            if (!(hit > 0 && hit < depth[j])) continue;
            if (wall === target) depth[j] = hit;
            else if (Number.isFinite(depth[j])) {
              const cutoff = eye + ((wall.height - eye) * depth[j]) / hit;
              cover[j] = Math.max(
                cover[j],
                Math.min(1, cutoff / target.height),
              );
            }
          }
        }
        ax = bx;
        ay = by;
      }
    }
    trace(target);
    // Discard whole lots outside the cone of rays before looking at
    // individual edges. The sides pass through the camera at depth zero.
    const right = left + width;
    const leftNorm = Math.hypot(1, left);
    const rightNorm = Math.hypot(1, right);
    for (const wall of walls) {
      const along = forward(wall.center);
      if (along < -wall.radius || along > distance + radius + wall.radius)
        continue;
      const lateral = across(wall.center);
      if (
        lateral < left * along - leftNorm * wall.radius ||
        lateral > right * along + rightNorm * wall.radius
      )
        continue;
      trace(wall);
    }
    const blocked = cover.reduce((sum, value) => sum + value, 0) / samples;
    // Give the middle of the frame extra weight. Prefer a broad front
    // over an end-on view of the same unobstructed building.
    return (
      blocked +
      0.24 * cover[5] +
      0.12 * Math.max(0, 1 - (width * distance) / (2 * radius))
    );
  }

  // Use separate camera paths. From farther away the line of sight
  // crosses additional city blocks and can run straight into a tower.
  function rank(pitch: number, wide: boolean) {
    const desktop = camera(pitch, 940, 667, wide);
    const phone = camera(pitch, 390, 844, wide);
    const angles = Array.from({ length: 36 }, (_, i) => {
      const bearing = i * 10 - 180;
      const pivot = wide ? center : detailCenter;
      const landscape = view(bearing, pivot, desktop);
      const portrait = view(bearing, pivot, phone);
      const worst = Math.max(landscape, portrait);
      return { bearing, score: 0.6 * worst + 0.2 * (landscape + portrait) };
    });
    return angles.sort((a, b) => a.score - b.score);
  }

  function route(initial: number, wide: boolean, prefer?: number) {
    let angles = rank(initial, wide);
    let lookDown: number | undefined;
    // In a canyon with no clear approach, move above the closest roofline.
    for (const pitch of [46, 34, 26, 19]) {
      if (angles[0].score < 0.3) break;
      const higher = rank(pitch, wide);
      if (higher[0].score < angles[0].score - 0.04) {
        angles = higher;
        lookDown = pitch;
      }
    }
    // Hold the direction when switching views if both are equally clear.
    const aligned = angles.find(angle => angle.bearing === prefer);
    const stops: number[] = [];
    if (aligned && aligned.score < angles[0].score + 0.07) stops.push(aligned.bearing);
    for (const angle of angles) {
      if (stops.length >= 6 || (stops.length >= 2 && angle.score > 0.5)) break;
      const separated = stops.every((stop) => {
        const delta = Math.abs(angle.bearing - stop);
        return delta >= 50 && delta <= 310;
      });
      if (separated) stops.push(angle.bearing);
    }
    return { stops, lookDown };
  }
  const detail = route(tilt, false);
  const wide = route(widePitch(target.height, radius), true, detail.stops[0]);
  return {
    viewAngles: detail.stops,
    viewPitch: detail.lookDown,
    wideAngles: wide.stops,
    widePitch: wide.lookDown,
  };
}

type Office = {
  geometry: Polygon | MultiPolygon;
  properties: {
    id: string;
    center: number[];
    heightM: number;
    floors: number;
    massing?: { polygon: number[][][]; top: number }[];
  };
};

export function officeViews(features: Office[]) {
  const tiles = new Map<string, Block[]>();
  const offices = features.flatMap(({ properties: p, geometry }) => {
    if (p.massing?.length)
      return p.massing.map((part) => block(part.polygon[0], part.top, p.id));
    const polygons =
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.coordinates;
    return polygons.map((poly) => block(poly[0], Math.max(p.heightM, 8), p.id));
  });
  for (const { properties: p, geometry } of features) {
    const [lng, lat] = p.center;
    const tx = Math.floor(((lng + 180) / 360) * 32768);
    const ty = Math.floor(
      (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 16384,
    );
    const neighbors = offices.slice();
    for (let x = tx - 1; x <= tx + 1; x++) {
      for (let y = ty - 1; y <= ty + 1; y++) {
        const key = x + "/" + y;
        if (!tiles.has(key)) tiles.set(key, readTile(x, y));
        neighbors.push(...tiles.get(key)!);
      }
    }
    const target = offices
      .filter((b) => b.id === p.id)
      .sort((a, b) => b.height - a.height)[0];
    if (!target) continue;
    // The viewer fits the entire footprint even when the top storeys
    // occupy a single offset wing, as at 345 Spear.
    const center = local(p.center);
    const radius = footprintRadius(p.center, geometry);
    const tallest = p.massing?.reduce((a, b) => a.top >= b.top ? a : b);
    const detailCenter = tallest
      ? pointOnFeature({ type: "Polygon", coordinates: tallest.polygon }).geometry.coordinates
      : p.center;
    Object.assign(p, {
      detailCenter: tallest ? detailCenter : undefined,
      ...sightlines(target, center, local(detailCenter), radius, neighbors, p.floors),
    });
  }
}
